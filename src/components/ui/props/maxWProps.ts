/** Maximum width by name, whatever the component's size. Next to `wFull` it fills a narrower parent. */

export interface MaxWProps {
  /** At most 20rem (320px) wide */
  maxWXs?: boolean;
  /** At most 24rem (384px) wide */
  maxWSm?: boolean;
  /** At most 28rem (448px) wide: a sign-in card, a short form */
  maxWMd?: boolean;
  /** At most 32rem (512px) wide */
  maxWLg?: boolean;
  /** At most 36rem (576px) wide */
  maxWXl?: boolean;
  /** About 80 characters of the component's own text wide at most: a line that reads well */
  maxWProse?: boolean;
}
