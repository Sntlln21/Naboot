/** Render the supplied CSS at each declared widget size for Android RemoteViews. */
const {chromium} = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const design = path.resolve('widget/preview.html');
const output = path.resolve('entries/assets/widget');
const layouts = path.resolve('build/resources-src/res/layout');
const sizes = ['2x2','2x3','2x4','3x2','3x3','3x4','4x2','4x3','4x4'];
const artworkScale = 3;
const origin = 'https://widget-reference.local/';
const fields = {
  ram: ['.specs div:nth-child(1) dd','left'],
  display: ['.specs div:nth-child(2) dd','left'],
  slot: ['.specs div:nth-child(3) dd','left'],
  architecture: ['.specs div:nth-child(4) dd','left'],
  androidUsage: ['.drive--android .drive-details span:first-child','left'],
  androidFree: ['.drive--android .drive-details span:last-child','right'],
  windowsUsage: ['.drive:not(.drive--android) .drive-details span:first-child','left'],
  windowsFree: ['.drive:not(.drive--android) .drive-details span:last-child','right'],
  status: ['#mount-status','center'],
};
const ns = 'xmlns:android="http://schemas.android.com/apk/res/android"';
const nativeArtwork = '.stage::before,.notice{display:none!important}.widget{box-shadow:var(--widget-rim)}';

function makeLayout(name, layout) {
  const format = value => Number(value.toFixed(2));
  let groups = [];
  for (const action of layout.buttons) {
    const last = groups.at(-1);
    if (last && Math.abs(last.y - action.y) < 1) last.buttons.push(action);
    else groups.push({y:action.y,h:action.h,buttons:[action]});
  }
  const space = (axis,amount) => amount > .01
    ? `      <FrameLayout android:layout_width="${axis === 'x' ? '0dp' : 'match_parent'}"
          android:layout_height="${axis === 'y' ? '0dp' : 'match_parent'}" android:layout_weight="${format(amount)}" />\n`
    : '';
  let y = 0;
  let rows = '';
  for (const group of groups) {
    rows += space('y',group.y-y);
    rows += `    <LinearLayout android:layout_width="match_parent" android:layout_height="0dp"
      android:layout_weight="${format(group.h)}" android:orientation="horizontal">\n`;
    let x = 0;
    for (const button of group.buttons) {
      rows += space('x',button.x-x);
      rows += `      <TextView android:id="@+id/widget_${button.id}" android:layout_width="0dp"
          android:layout_height="match_parent" android:layout_weight="${format(button.w)}"
          android:importantForAccessibility="yes" android:focusable="true" />\n`;
      x = button.x + button.w;
    }
    rows += space('x',layout.width-x);
    rows += '    </LinearLayout>\n';
    y = group.y + group.h;
  }
  rows += space('y',layout.height-y);
  const filename = name === '4x4' ? 'widget_launch' : 'widget_launch_' + name;
  fs.writeFileSync(path.join(layouts,filename+'.xml'),`<FrameLayout ${ns} android:id="@+id/widget_surface"
    android:layout_width="match_parent" android:layout_height="match_parent">
  <ImageView android:id="@+id/launch_widget_icon" android:layout_width="match_parent" android:layout_height="match_parent"
      android:scaleType="fitCenter" android:src="@drawable/widget_design_default" android:importantForAccessibility="no" />
  <LinearLayout android:layout_width="match_parent" android:layout_height="match_parent"
      android:orientation="vertical" android:layoutDirection="ltr">
${rows}  </LinearLayout>
</FrameLayout>\n`);
}

async function main() {
  fs.mkdirSync(output,{recursive:true});
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,args:['--no-sandbox']});
  const order = {};
  try {
    for (const theme of ['light','dark']) {
      const page = await browser.newPage({viewport:{width:760,height:720},deviceScaleFactor:artworkScale,
        colorScheme:theme,offline:true,reducedMotion:'reduce'});
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/*',route => route.request().url().startsWith(origin)
        ? route.fulfill({path:design,contentType:'text/html'}) : route.abort());
      for (const size of sizes) {
        await page.goto(origin+'?size='+size);
        await page.addStyleTag({content:nativeArtwork});
        assert.equal(await page.locator('.resize-grip').isVisible(),false);
        await page.evaluate(() => document.fonts.ready);
        for (const mount of ['unmounted','mounted']) {
          const name = theme+'_'+mount+'_'+size;
          if (mount === 'mounted') {
            await page.locator('#mount').click();
            await page.locator('#mount').evaluate(el => el.removeAttribute('data-mount-feedback'));
          }
          const measured = await page.evaluate(keys => {
            const widget = document.querySelector('.widget');
            const rect = widget.getBoundingClientRect();
            const box = el => {
              const at = el.getBoundingClientRect();
              return {x:at.left-rect.left,y:at.top-rect.top,w:at.width,h:at.height};
            };
            const measure = (el,align) => {
              const css = getComputedStyle(el);
              let area = box(el);
              if (el.id === 'mount-status') {
                area.x += 4; area.w -= 8;
              } else if (el.closest('.drive-details')) {
                const line = box(el.parentElement);
                area = align === 'right' ? {...area,x:line.x+line.w*.57,w:line.w*.43} : {...area,w:line.w*.55};
              } else if (el.parentElement.parentElement.classList.contains('specs')) {
                area.w = Math.max(area.w,box(el.parentElement).w);
              }
              return {...area,align,color:css.color,font:parseFloat(css.fontSize),bold:Number(css.fontWeight)>=600};
            };
            const fields = {};
            for (const [name,[selector,align]] of Object.entries(keys)) {
              const el = document.querySelector(selector);
              if (!el.getClientRects().length) continue;
              el.style.removeProperty('color');
              fields[name] = measure(el,align);
              el.style.color = 'transparent';
            }
            const meters = {};
            for (const [key,selector] of [['android','.drive--android meter'],['windows','.drive:not(.drive--android) meter']]) {
              const meter = document.querySelector(selector);
              if (!meter.getClientRects().length) continue;
              meters[key] = {...box(meter),color:getComputedStyle(meter).getPropertyValue('--drive-color').trim()};
              meter.value = 0;
            }
            document.body.style.background = 'transparent';
            document.querySelector('.stage').style.setProperty('background','transparent');
            return {
              width:rect.width,height:rect.height,fields,meters,
              buttons:['quickboot','mount'].map(id=>({id,...box(document.getElementById(id))}))
            };
          },fields);
          const [cols,rows] = size.split('x').map(Number);
          assert.equal(measured.width,cols*112);
          assert.equal(measured.height,rows*112);
          await page.locator('.widget').screenshot({path:path.join(output,name+'.png'),omitBackground:true});
          order[name]=measured;
          if (theme === 'light' && mount === 'unmounted') makeLayout(size,measured);
        }
      }
      assert.deepEqual(errors,[]);
      await page.close();
    }
  } finally { await browser.close(); }
  fs.writeFileSync(path.join(output,'design.json'),JSON.stringify(order));
  // Let the launcher render the supplied, finished full-size demo while adding the widget.
  const browserForPreview = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,args:['--no-sandbox']});
  try {
    const page = await browserForPreview.newPage({viewport:{width:760,height:720},
      deviceScaleFactor:artworkScale,offline:true,reducedMotion:'reduce'});
    await page.route('**/*',route => route.request().url() === origin
      ? route.fulfill({path:design,contentType:'text/html'}) : route.abort());
    await page.goto(origin);
    await page.addStyleTag({content:nativeArtwork});
    assert.equal(await page.locator('.resize-grip').isVisible(),false);
    await page.evaluate(() => {
      document.body.style.background = 'transparent';
      document.querySelector('.stage').style.background = 'transparent';
    });
    const drawable=path.resolve('build/resources-src/res/drawable-nodpi/widget_design_default.png');
    await page.locator('.widget').screenshot({path:drawable,omitBackground:true});
  } finally { await browserForPreview.close(); }
  console.log('Rendered all nine sizes in both palettes and mount states.');
}
main().catch(error => { console.error(error); process.exitCode=1; });
