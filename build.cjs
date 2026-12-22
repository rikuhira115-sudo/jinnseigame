// Generate an offline copy of the main game or the previous edition.
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname,name),'utf8');
const args = process.argv.slice(2), classic = args.includes('--classic');
const out = path.resolve(args.find(arg => arg !== '--classic') || (classic?'LIFE-classic.html':'LIFE.html'));
const inputs = ['index.html','classic.html'].map(f=>path.join(__dirname,f));
if (!out.endsWith('.html') || inputs.some(f=>path.resolve(f)===out || fs.existsSync(out)&&fs.existsSync(f)&&fs.realpathSync(out)===fs.realpathSync(f))) {
  throw Error('出力先には index.html と classic.html 以外の HTML ファイルを指定してください。');
}
const html = read(classic?'classic.html':'index.html')
  .replace(/\?v=\d+(?=")/g,'')
  .replace(/<link rel="stylesheet" href="([^"]+)">/,(_,file)=>'<style>\n'+read(file)+'\n</style>')
  .replace(/<script (?:defer )?src="([\w./-]+\.js)"><\/script>/g,(_,file)=>'<script>\n'+read(file).replace(/<\/script/gi,'<\\/script')+'\n</script>');
if (/<script [^>]*src=|<link rel="stylesheet"/.test(html)) throw Error('外部ファイルが残っています。');
fs.writeFileSync(out,html);
console.log(out);
