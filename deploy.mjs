// Derlenen dosyaları vault'taki eklenti klasörüne kopyalar.
// Kullanım: npm run deploy   (VAULT ortam değişkeniyle vault yolu değiştirilebilir)
import { cpSync, mkdirSync, existsSync } from "fs";
import { join } from "path";

const vault = process.env.VAULT ?? "E:/AI training/obsidian/AI training";
const target = join(vault, ".obsidian", "plugins", "execute-code-plus");
mkdirSync(target, { recursive: true });
for (const f of ["main.js", "manifest.json", "styles.css"]) {
	if (existsSync(f)) cpSync(f, join(target, f));
}
console.log("Deployed to", target);
