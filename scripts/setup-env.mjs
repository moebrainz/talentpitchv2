// Prepares the local settings files. Creates what is missing, fills in blank secrets and keeps everything else.
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SECRETS = ['AUTH_SECRET', 'SIGNING_SECRET'];
const pathOf = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));

/** Windows PowerShell can save text as UTF-16 or with a hidden first character, which Node cannot read here. */
function read(path) {
  const bytes = readFileSync(path);
  const utf16 = bytes[0] === 0xff && bytes[1] === 0xfe;
  return bytes.toString(utf16 ? 'utf16le' : 'utf8').replace(/^\uFEFF/, '');
}

for (const app of ['api', 'web']) {
  const path = pathOf(`apps/${app}/.env`);
  const created = !existsSync(path);
  let text = read(created ? `${path}.example` : path);
  const filled = [];
  for (const name of app === 'api' ? SECRETS : []) {
    const line = new RegExp(`^[ \\t]*${name}[ \\t]*=(.*)$`, 'gm');
    // When a name is there twice, Node uses the last one.
    const value = [...text.matchAll(line)]
      .at(-1)?.[1]
      .trim()
      .replace(/^(["'])(.*)\1$/, '$2');
    if (value && value.length >= 32) continue;
    text = `${text.replace(line, '').trimEnd()}\n${name}=${randomBytes(32).toString('base64url')}\n`;
    filled.push(name);
  }
  writeFileSync(path, text);
  console.log(
    `apps/${app}/.env: ${created ? 'created' : 'kept'}${filled.length ? `, filled in ${filled.join(' and ')}` : ''}`,
  );
}

const overriding = SECRETS.filter((name) => name in process.env);
if (overriding.length) {
  console.log(
    `\nThis terminal has its own ${overriding.join(' and ')}, which would win over the file. Open a new terminal before you go on.`,
  );
}
