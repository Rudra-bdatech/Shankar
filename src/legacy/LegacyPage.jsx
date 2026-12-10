import { createElement } from "react";
import { attrsToProps } from "./document.js";

/**
 * Renders the children of the original #page wrapper (header, content, footer) as React elements with the
 * original attributes and markup. `prefix` adds text for screen readers and agents before them; `replace` swaps the inner HTML of a section, found by its id.
 */
export default function LegacyPage({ sections, replace = {}, prefix }) {
  const out = sections.map((s, i) => {
    const props = attrsToProps(s.attrs);
    const html = replace[props.id] ?? s.inner;
    return createElement(s.tag, { key: i, ...props, dangerouslySetInnerHTML: { __html: html } });
  });
  if (prefix) out.unshift(<div key="prefix" className="screen-reader-text" dangerouslySetInnerHTML={{ __html: prefix }} />);
  return out;
}
