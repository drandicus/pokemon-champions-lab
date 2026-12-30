import { Fragment } from 'react';
import { IC, TC, inkOn } from '../lib/typeStyle.js';

export const TypeTag = ({ type }) => (
  <span className="ty" style={{ '--c': TC[type], '--i': inkOn(type) }}>
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: IC[type] }}
    />
    {type}
  </span>
);
/** Several tags with a space between them, so they can wrap. */
export const TypeTags = ({ types }) =>
  types.map((t, i) => (
    <Fragment key={t}>
      {i > 0 && ' '}
      <TypeTag type={t} />
    </Fragment>
  ));
