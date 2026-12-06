// Tek komutla sürüm yayınlar.
//
//   npm run release -- patch        # 0.1.0 -> 0.1.1   (minor / major / x.y.z de olur)
//   npm run release -- patch --dry-run   # hiçbir şeyi değiştirmeden kontrol eder
//
// Adımlar: kontrol -> sürüm artır (package.json, manifest.json, versions.json, CHANGELOG.md)
//          -> derle -> commit -> push -> GitHub release (main.js, manifest.json, styles.css).
// Sürüm notları CHANGELOG.md içindeki "## [Unreleased]" bölümünden alınır.
import { spawnSync } from "child_process";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const bump = args.find((a) => !a.startsWith("--"));
if (!bump || !/^(patch|minor|major|\d+\.\d+\.\d+)$/.test(bump)) {
	console.error("Kullanım: npm run release -- <patch|minor|major|x.y.z> [--dry-run]");
	process.exit(1);
}

const run = (cmd, { capture = false, allowFail = false } = {}) => {
	const r = spawnSync(cmd, { shell: true, encoding: "utf8", stdio: capture ? ["ignore", "pipe", "pipe"] : "inherit" });
	if (r.status !== 0 && !allowFail) {
		if (capture) console.error(r.stderr);
		console.error(`Başarısız: ${cmd}`);
		process.exit(1);
	}
	return (r.stdout ?? "").trim();
};
const step = (msg) => console.log(`\n==> ${msg}`);

// 1. Ön kontroller
step("Kontroller");
if (run("git branch --show-current", { capture: true }) !== "master") {
	console.error("Release yalnızca master dalından yapılır."); process.exit(1);
}
if (run("git status --porcelain", { capture: true }) !== "") {
	console.error("Çalışma dizini temiz değil. Önce commit et."); process.exit(1);
}
run("gh auth status", { capture: true });
const changelogRaw = readFileSync("CHANGELOG.md", "utf8");
const hasUnreleased = /^## \[Unreleased\]/m.test(changelogRaw);
if (!hasUnreleased) {
	console.error("CHANGELOG.md içinde '## [Unreleased]' bölümü yok. Yaptığın değişiklikleri oraya yaz."); process.exit(1);
}
const unreleasedBody = changelogRaw.replace(/\r\n/g, "\n")
	.match(/^## \[Unreleased\]\n([\s\S]*?)(?=^## \[|(?![\s\S]))/m)?.[1].trim() ?? "";
if (!unreleasedBody) {
	console.error("'## [Unreleased]' bölümü boş. Sürüm notlarını yaz."); process.exit(1);
}
console.log(`Sürüm notları:\n${unreleasedBody}`);

if (dryRun) {
	console.log(`\n[dry-run] '${bump}' ile sürüm artırılır, derlenir, commit/push edilir ve GitHub release açılırdı. Hiçbir şey değiştirilmedi.`);
	process.exit(0);
}

// 2. Sürümü artır (npm "version" betiği manifest.json, versions.json ve CHANGELOG.md'yi günceller)
step("Sürüm artırılıyor");
run(`npm version ${bump} --no-git-tag-version`);
const version = JSON.parse(readFileSync("package.json", "utf8")).version;

// 3. Sonraki sürüm için boş [Unreleased] bölümü ekle
const bumped = readFileSync("CHANGELOG.md", "utf8");
const eol = bumped.includes("\r\n") ? "\r\n" : "\n";
writeFileSync("CHANGELOG.md", bumped.replace(/^## \[/m, `## [Unreleased]${eol}${eol}${eol}## [`));

// 4. Derle ve commit/push
step(`Derleniyor (${version})`);
run("npm run build");
step("Commit ve push");
run("git add package.json package-lock.json manifest.json versions.json CHANGELOG.md");
run(`git commit -m "Release ${version}" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"`);
run("git push origin master");

// 5. GitHub release
step("GitHub release");
const notesFile = join(tmpdir(), `release-notes-${version}.md`);
writeFileSync(notesFile, unreleasedBody + "\n");
const assets = ["main.js", "manifest.json", "src/styles.css"].filter((f) => existsSync(f));
run(`gh release create ${version} ${assets.join(" ")} --target master --title "${version}" --notes-file "${notesFile}"`);
console.log(`\nTamam: ${version} yayınlandı.`);
