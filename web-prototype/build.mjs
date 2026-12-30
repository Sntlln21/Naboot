import {mkdir, readFile, writeFile} from 'node:fs/promises';

const read = name => readFile(new URL('./worker/' + name, import.meta.url), 'utf8');
const join = async names => (await Promise.all(names.map(read))).join('\n');

export async function render() {
  const [base, widget, styles, icons, scripts] = await Promise.all([
    read('preview.html'),
    read('widget-preview.html'),
    join(['multiboot.css', 'hardware-dashboard.css', 'layout.css']),
    read('fluent-icons.svg'),
    join(['multiboot-model.js', 'hardware-dashboard.js', 'boot-recovery.js', 'multiboot.js'])
  ]);
  const preview = base
    .replace('</head>', () => '<style>' + styles + '</style>\n</head>')
    .replace('class="bottom-pill-wrap">', () => 'class="bottom-pill-wrap">\n' + icons)
    .replace('</body>', () => '<script>' + scripts + '</script>\n</body>');
  return {preview, widget};
}

const output = new URL('./dist/', import.meta.url);
const {preview, widget} = await render();
for (const [path, html] of [['preview', preview], ['widget-preview', widget]]) {
  const directory = new URL(path + '/', output);
  await mkdir(directory, {recursive: true});
  await writeFile(new URL('index.html', directory), html);
}
