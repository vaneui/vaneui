/**
 * Text roles (Text only): one prop for a use of body text, standing for the props a page would
 * write out for it. A prop of the same category set next to a role wins over the role
 * (`<Text caption danger>` is `xs danger`).
 */

export interface TextRoleProps {
  /** Intro paragraph under a heading: large secondary text (lg secondary) */
  lead?: boolean;
  /** Short name above or beside a value: small medium-weight text (sm fontMedium) */
  label?: boolean;
  /** Fine print, a timestamp or a note under an image: extra-small secondary text (xs secondary) */
  caption?: boolean;
  /** A KPI figure: extra-large semibold text with tabular digits (xl fontSemibold tabularNums) */
  metric?: boolean;
}
