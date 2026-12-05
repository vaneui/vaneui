/**
 * Autosize prop for the Textarea, Input and Select
 */

export interface AutosizeProps {
  /** Size the field from its content (field-sizing: content): a Textarea grows in height, with no resize handle (`rows` sets the minimum height); an Input grows with its text from about 4 characters (or its placeholder) up to the width of its container; a Select is as wide as its selected option */
  autosize?: boolean;
}
