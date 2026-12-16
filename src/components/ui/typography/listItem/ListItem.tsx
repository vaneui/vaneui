import { forwardRef } from 'react';
import type { ListItemProps } from './ListItemProps';
import type { TruncateKey } from '../../props';
import { ComponentKeys } from '../../props';
import { useTheme } from "../../../themeContext";
import { ThemedComponent } from "../../../themedComponent";
import { pickFirstTruthyKeyByCategory } from "../../../utils/componentUtils";
import { defaultListItemTheme } from "./defaultListItemTheme";

/** Every truncate key switched off on the `<li>`: `overflow: hidden` clips an outside marker and
 *  line clamping needs a display that drops it, so a truncated or clamped item cuts its text in an
 *  inner span and the `<li>` stays a list item. `noTruncate` then has nothing left to undo. */
const NO_TRUNCATION = Object.fromEntries(ComponentKeys.truncate.map(key => [key, false])) as Record<TruncateKey, false>;
const LINE_CLAMP: Partial<Record<TruncateKey, number>> = { lineClamp2: 2, lineClamp3: 3, lineClamp4: 4, lineClamp5: 5 };

// `icon` replaces the native list marker; data-has-icon suppresses list-style via base selector
export const ListItem = forwardRef<HTMLLIElement, ListItemProps>(
  function ListItem({ icon, children, ...rest }, ref) {
    const theme = useTheme();
    const itemTheme = theme?.listItem ?? defaultListItemTheme;
    const dataAttr = icon ? { 'data-has-icon': 'true' as const } : {};
    const truncation = pickFirstTruthyKeyByCategory(
      rest as Record<string, unknown>, itemTheme.defaults as Record<string, unknown>, 'truncate');
    const clamp = truncation ? LINE_CLAMP[truncation] : undefined;
    const content = truncation === 'truncate'
      ? <span className="vane-list-item-text truncate">{children}</span>
      : clamp
        ? <span className="vane-list-item-text vane-list-item-clamp" style={{ WebkitLineClamp: clamp }}>{children}</span>
        : children;
    return (
      <ThemedComponent ref={ref} theme={itemTheme} {...rest} {...NO_TRUNCATION} {...dataAttr}>
        {icon ? (
          // me- (margin-inline-end) keeps the icon-to-text gap on the correct side under RTL.
          <span aria-hidden="true" className="vane-list-item-icon me-(--gap) inline-flex items-center justify-center align-middle h-(--icon-size) min-w-(--icon-size)">
            {icon}
          </span>
        ) : null}
        {content}
      </ThemedComponent>
    );
  }
);

ListItem.displayName = 'ListItem';
