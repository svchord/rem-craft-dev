
(async () => {
  const item = document.querySelector('#layouts .layout-tab-bar .item--focus');
  if (!item) return JSON.stringify({err:'no item'});
  const body = document.body;
  const had = body.classList.contains('body--toolbar-hide');
  // 直接测：临时把 class 去掉并立刻读，不让宿主有机会写回
  body.classList.remove('body--toolbar-hide');
  const cs = getComputedStyle(item);
  const out = { had, outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth, outlineColor: cs.outlineColor, bodyClass: body.className.includes('toolbar-hide') };
  if (had) body.classList.add('body--toolbar-hide');
  return JSON.stringify(out);
})()
