(() => {
  'use strict';
  const app = document.querySelector('#woa-ui');
  if (!app) return;

  const panels = ['.wx-body','.wx-sidebar','.wx-shortcuts','.dialog','.suite-panel','.language-options'];
  const selector = panels.join(',');
  const owners = new Map();
  let frame = 0;
  const resize = window.ResizeObserver ? new ResizeObserver(schedule) : null;

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  function addTrack(owner, axis) {
    const track = document.createElement('div');
    track.className = 'app-scrollbar';
    track.dataset.axis = axis;
    const panel = panels.find(candidate => owner.matches(candidate));
    track.dataset.owner = panel === ".language-options" && owner.id ? owner.id : panel.slice(1);
    track.hidden = true;
    track.setAttribute('aria-hidden','true');
    const thumb = document.createElement('div');
    thumb.className = 'app-scroll-thumb';
    track.append(thumb);
    app.append(track);
    const vertical = axis === 'y';
    const position = vertical ? 'scrollTop' : 'scrollLeft';
    const coordinate = vertical ? 'clientY' : 'clientX';
    const item = {track,thumb,axis,vertical,position};
    let drag;
    thumb.addEventListener('pointerdown', event => {
      if (event.button !== 0 || item.travel <= 0 || item.range <= 0) return;
      event.preventDefault();
      event.stopPropagation();
      drag = {id:event.pointerId, pointer:event[coordinate], offset:owner[position], ratio:item.range / item.travel};
      thumb.setPointerCapture(event.pointerId);
    });
    thumb.addEventListener('pointermove', event => {
      if (drag?.id === event.pointerId) owner[position] = drag.offset + (event[coordinate] - drag.pointer) * drag.ratio;
    });
    thumb.addEventListener('lostpointercapture', () => { drag = null; });
    return item;
  }

  function bounds(owner) {
    const area = {top:0,left:0,right:innerWidth,bottom:innerHeight};
    for (let parent = owner.parentElement; parent && parent !== app; parent = parent.parentElement) {
      const style = getComputedStyle(parent);
      const rect = parent.getBoundingClientRect();
      if (style.overflowX !== 'visible') {
        area.left = Math.max(area.left,rect.left + parent.clientLeft);
        area.right = Math.min(area.right,rect.left + parent.clientLeft + parent.clientWidth);
      }
      if (style.overflowY !== 'visible') {
        area.top = Math.max(area.top,rect.top + parent.clientTop);
        area.bottom = Math.min(area.bottom,rect.top + parent.clientTop + parent.clientHeight);
      }
    }
    return area;
  }

  function position(owner, item, rect, clip, rtl) {
    const {track,thumb,vertical} = item;
    const size = (vertical ? owner.clientHeight : owner.clientWidth) - 4;
    const extent = vertical ? owner.scrollHeight : owner.scrollWidth;
    const range = extent - size - 4;
    const hide = size < 12 || range < 2;
    if (track.hidden !== hide) track.hidden = hide;
    if (hide) return;

    const reverse = !vertical && rtl;
    const offset = Math.max(0,Math.min(range,owner[item.position] * (reverse ? -1 : 1)));
    const length = Math.min(size,34,Math.max(14,.65 * size * size / extent));
    const travel = size - length;
    const nearStart = offset < range / 2;
    const distance = Math.min(offset,range - offset);
    const atEdge = distance <= 1;
    const visibility = atEdge ? 0 : Math.min(1,distance / Math.min(36,range * .45));
    const progress = offset / range;
    item.range = range;
    item.travel = travel;
    const innerLeft = rect.left + owner.clientLeft;
    const innerTop = rect.top + owner.clientTop;
    const crossSize = 10;
    const left = vertical ? (rtl ? innerLeft : innerLeft + owner.clientWidth - crossSize) : innerLeft + 2;
    const top = vertical ? innerTop + 2 : innerTop + owner.clientHeight - crossSize;
    const width = vertical ? crossSize : size;
    const height = vertical ? size : crossSize;
    track.style.left = left + 'px';
    track.style.top = top + 'px';
    track.style.width = width + 'px';
    track.style.height = height + 'px';
    const inset = [clip.top - top,left + width - clip.right,top + height - clip.bottom,clip.left - left];
    track.style.clipPath = 'inset(' + inset.map(value => Math.max(0,value) + 'px').join(' ') + ')';
    thumb.style[vertical ? 'top' : 'left'] = travel * (reverse ? 1 - progress : progress) + 'px';
    thumb.style[vertical ? 'height' : 'width'] = length + 'px';
    thumb.style.setProperty('--thumb-shrink',String(.3 + .7 * visibility));
    thumb.style.setProperty('--thumb-visibility',String(visibility));
    thumb.dataset.edge = nearStart ? 'start' : 'end';
    thumb.dataset.edgeHidden = String(atEdge);
  }

  function update() {
    frame = 0;
    for (const [owner,items] of owners) {
      if (owner.isConnected) continue;
      resize?.unobserve(owner);
      items.forEach(item => item.track.remove());
      owners.delete(owner);
    }

    for (const owner of app.querySelectorAll(selector)) {
      let items = owners.get(owner);
      const inactive = !owner.getClientRects().length || owner.closest('[inert],[hidden],[aria-hidden=true]');
      if (inactive) {
        items?.forEach(item => { if (!item.track.hidden) item.track.hidden = true; });
        continue;
      }
      if (!items) {
        items = [addTrack(owner,'y'),addTrack(owner,'x')];
        owners.set(owner,items);
        resize?.observe(owner);
      }
      const rect = owner.getBoundingClientRect();
      const clip = bounds(owner);
      const rtl = getComputedStyle(owner).direction === 'rtl';
      for (const item of items) {
        item.track.classList.toggle('over-dialog',Boolean(owner.closest('.modal-shade,.language-options')));
        position(owner,item,rect,clip,rtl);
      }
    }
  }

  new MutationObserver(schedule).observe(app,{
    subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden','inert','aria-hidden','dir']
  });
  // Overlay geometry is updated after layout, pane opening animations, and native scrolling.
  document.addEventListener('scroll',schedule,{capture:true,passive:true});
  window.addEventListener('resize',schedule,{passive:true});
  window.visualViewport?.addEventListener('resize',schedule,{passive:true});
  app.addEventListener('transitionend',schedule);
  schedule();
})();
