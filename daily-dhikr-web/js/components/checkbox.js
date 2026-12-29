/**
 * Shared accessible checkbox with an explicit DOM checkmark SVG (.cb-tick)
 * inside a custom wrapper (.cb-wrap) so checked indicators never depend on
 * <input>::after pseudo-elements or data-URI CSS backgrounds.
 */
export function renderCheckbox({
  attrs = '',
  checked = false,
  disabled = false,
  compact = false,
} = {}) {
  const wrapClass = ['cb-wrap', compact ? 'cb-wrap--sm' : '', disabled ? 'is-disabled' : '']
    .filter(Boolean)
    .join(' ');
  const extraAttrs = attrs ? ` ${attrs.trim()}` : '';
  const checkedAttr = checked ? ' checked' : '';
  const disabledAttr = disabled ? ' disabled' : '';
  return `<span class="${wrapClass}"><input class="cb-input" type="checkbox"${extraAttrs}${checkedAttr}${disabledAttr} /><span class="cb-box" aria-hidden="true"><svg class="cb-tick" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3.2 8.4L6.4 11.6L12.8 4.8" /></svg></span></span>`;
}
