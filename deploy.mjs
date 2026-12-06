// Kopyalar: derlenen main.js, manifest.json ve src/styles.css -> vault'taki eklenti klasörü.
// Kullanım: npm run deploy   (VAULT ortam değişkeniyle vault yolu değiştirilebilir)
import { cpSync, mkdirSync, existsSync } from "fs";
import { join } from "path";

const vault = process.env.VAULT ?? "E:/AI training/obsidian/AI training";
const target = join(vault, ".obsidian", "plugins", "execute-code-plus");
mkdirSync(target, { recursive: true });

const files = [
	["main.js", "main.js"],
	["manifest.json", "manifest.json"],
	["src/styles.css", "styles.css"],
];
for (const [from, to] of files) {
	if (existsSync(from)) cpSync(from, join(target, to));
	else console.warn("Missing:", from);
}
console.log("Deployed to", target);
