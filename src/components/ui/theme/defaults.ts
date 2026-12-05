import type { ThemeDefaults } from '../../themeContext';

import { buttonDefaults } from '../button/buttonDefaults';
import { buttonSpinnerDefaults } from '../button/buttonSpinnerDefaults';
import { iconButtonDefaults } from '../iconButton/iconButtonDefaults';
import { badgeDefaults } from '../badge/badgeDefaults';
import { iconDefaults } from '../icon/iconDefaults';
import { chipDefaults } from '../chip/chipDefaults';
import { codeDefaults } from '../code/codeDefaults';
import { cardDefaults } from '../card/cardDefaults';
import { cardHeaderDefaults } from '../card/cardHeaderDefaults';
import { cardBodyDefaults } from '../card/cardBodyDefaults';
import { cardFooterDefaults } from '../card/cardFooterDefaults';
import { dividerDefaults } from '../divider/dividerDefaults';
import { containerDefaults } from '../container/containerDefaults';
import { rowDefaults } from '../row/rowDefaults';
import { colDefaults } from '../col/colDefaults';
import { stackDefaults } from '../stack/stackDefaults';
import { sectionDefaults } from '../section/sectionDefaults';
import { gridDefaults } from '../grid/gridDefaults';
import { checkboxInputDefaults } from '../checkbox/checkboxInputDefaults';
import { checkboxCheckDefaults } from '../checkbox/checkboxCheckDefaults';
import { checkboxWrapperDefaults } from '../checkbox/checkboxWrapperDefaults';
import { checkboxIndeterminateDefaults } from '../checkbox/checkboxIndeterminateDefaults';
import { labelDefaults } from '../label/labelDefaults';
import { fieldDefaults } from '../field/fieldDefaults';
import { alertDefaults } from '../alert/alertDefaults';
import { spinnerDefaults } from '../spinner/spinnerDefaults';
import { progressDefaults } from '../progress/progressDefaults';
import { progressFillDefaults } from '../progress/progressFillDefaults';
import { tooltipDefaults } from '../tooltip/tooltipDefaults';
import { fieldLabelDefaults } from '../field/fieldLabelDefaults';
import { fieldControlRowDefaults } from '../field/fieldControlRowDefaults';
import { fieldDescriptionDefaults } from '../field/fieldDescriptionDefaults';
import { fieldErrorDefaults } from '../field/fieldErrorDefaults';
import { imgDefaults } from '../img/imgDefaults';
import { inputDefaults } from '../input/inputDefaults';
import { inputErrorIconDefaults } from '../input/inputErrorIconDefaults';
import { inputWrapperDefaults } from '../input/inputWrapperDefaults';
import { inputSectionDefaults } from '../input/inputSectionDefaults';
import { textareaDefaults } from '../textarea/textareaDefaults';
import { selectDefaults } from '../select/selectDefaults';
import { selectChevronDefaults } from '../select/selectChevronDefaults';
import { selectWrapperDefaults } from '../select/selectWrapperDefaults';
import { switchInputDefaults } from '../switch/switchInputDefaults';
import { switchThumbDefaults } from '../switch/switchThumbDefaults';
import { switchWrapperDefaults } from '../switch/switchWrapperDefaults';
import { radioInputDefaults } from '../radio/radioInputDefaults';
import { radioDotDefaults } from '../radio/radioDotDefaults';
import { radioWrapperDefaults } from '../radio/radioWrapperDefaults';
import { radioGroupDefaults } from '../radio/radioGroupDefaults';
import { overlayDefaults } from '../overlay/overlayDefaults';
import { kbdDefaults } from '../kbd/kbdDefaults';
import { markDefaults } from '../mark/markDefaults';
import { modalContentDefaults } from '../modal/modalContentDefaults';
import { modalOverlayDefaults } from '../modal/modalOverlayDefaults';
import { modalHeaderDefaults } from '../modal/modalHeaderDefaults';
import { modalBodyDefaults } from '../modal/modalBodyDefaults';
import { modalFooterDefaults } from '../modal/modalFooterDefaults';
import { modalCloseButtonDefaults } from '../modal/modalCloseButtonDefaults';
import { popupDefaults } from '../popup/popupDefaults';
import { menuItemDefaults } from '../menu/menuItemDefaults';
import { menuPopupDefaults } from '../menu/menuPopupDefaults';
import { menuDividerDefaults } from '../divider/menuDividerDefaults';
import { menuLabelDefaults } from '../menu/menuLabelDefaults';
import { navLinkDefaults } from '../navLink/navLinkDefaults';
import { navLinkLabelDefaults } from '../navLink/navLinkLabelDefaults';
import { tableDefaults } from '../table/tableDefaults';
import { theadDefaults } from '../table/theadDefaults';
import { tbodyDefaults } from '../table/tbodyDefaults';
import { tfootDefaults } from '../table/tfootDefaults';
import { trDefaults } from '../table/trDefaults';
import { thDefaults } from '../table/thDefaults';
import { tdDefaults } from '../table/tdDefaults';
import { captionDefaults } from '../table/captionDefaults';
import { avatarDefaults } from '../avatar/avatarDefaults';
import { avatarGroupDefaults } from '../avatar/avatarGroupDefaults';
import { skeletonDefaults } from '../skeleton/skeletonDefaults';
import { breadcrumbDefaults } from '../breadcrumb/breadcrumbDefaults';
import { breadcrumbListDefaults } from '../breadcrumb/breadcrumbListDefaults';
import { breadcrumbItemDefaults } from '../breadcrumb/breadcrumbItemDefaults';
import { breadcrumbSeparatorDefaults } from '../breadcrumb/breadcrumbSeparatorDefaults';
import { segmentedControlDefaults } from '../segmentedControl/segmentedControlDefaults';
import { segmentedControlItemDefaults } from '../segmentedControl/segmentedControlItemDefaults';
import { accordionDefaults } from '../accordion/accordionDefaults';
import { accordionItemDefaults } from '../accordion/accordionItemDefaults';
import { accordionSummaryDefaults } from '../accordion/accordionSummaryDefaults';
import { accordionContentDefaults } from '../accordion/accordionContentDefaults';
import { accordionChevronDefaults } from '../accordion/accordionChevronDefaults';
import {
  pageTitleDefaults,
  sectionTitleDefaults,
  titleDefaults,
  textDefaults,
  blockquoteDefaults,
  blockquoteCiteDefaults,
  linkDefaults,
  listItemDefaults,
  listDefaults,
} from '../typography';

export const themeDefaults: ThemeDefaults = {
  button: {
    main: buttonDefaults,
    spinner: buttonSpinnerDefaults,
  },
  iconButton: iconButtonDefaults,
  badge: badgeDefaults,
  icon: iconDefaults,
  chip: chipDefaults,
  code: codeDefaults,
  kbd: kbdDefaults,
  mark: markDefaults,
  card: {
    main: cardDefaults,
    header: cardHeaderDefaults,
    body: cardBodyDefaults,
    footer: cardFooterDefaults,
  },
  divider: dividerDefaults,
  container: containerDefaults,
  row: rowDefaults,
  col: colDefaults,
  stack: stackDefaults,
  section: sectionDefaults,
  grid2: gridDefaults,
  grid3: gridDefaults,
  grid4: gridDefaults,
  grid5: gridDefaults,
  grid6: gridDefaults,
  pageTitle: pageTitleDefaults,
  sectionTitle: sectionTitleDefaults,
  title: titleDefaults,
  text: textDefaults,
  blockquote: blockquoteDefaults,
  blockquoteCite: blockquoteCiteDefaults,
  link: linkDefaults,
  listItem: listItemDefaults,
  list: listDefaults,
  checkbox: {
    input: checkboxInputDefaults,
    check: checkboxCheckDefaults,
    indeterminate: checkboxIndeterminateDefaults,
    wrapper: checkboxWrapperDefaults,
  },
  label: labelDefaults,
  field: {
    main: fieldDefaults,
    label: fieldLabelDefaults,
    controlRow: fieldControlRowDefaults,
    description: fieldDescriptionDefaults,
    error: fieldErrorDefaults,
  },
  img: imgDefaults,
  input: inputDefaults,
  inputErrorIcon: inputErrorIconDefaults,
  inputWrapper: inputWrapperDefaults,
  inputSection: inputSectionDefaults,
  textarea: textareaDefaults,
  select: selectDefaults,
  selectChevron: selectChevronDefaults,
  selectWrapper: selectWrapperDefaults,
  switch: {
    input: switchInputDefaults,
    thumb: switchThumbDefaults,
    wrapper: switchWrapperDefaults,
  },
  radio: {
    input: radioInputDefaults,
    dot: radioDotDefaults,
    wrapper: radioWrapperDefaults,
  },
  radioGroup: radioGroupDefaults,
  overlay: overlayDefaults,
  modal: {
    content: modalContentDefaults,
    overlay: modalOverlayDefaults,
    header: modalHeaderDefaults,
    body: modalBodyDefaults,
    footer: modalFooterDefaults,
    closeButton: modalCloseButtonDefaults,
  },
  popup: popupDefaults,
  tooltip: tooltipDefaults,
  alert: alertDefaults,
  spinner: spinnerDefaults,
  progress: {
    main: progressDefaults,
    fill: progressFillDefaults,
  },
  menu: {
    item: menuItemDefaults,
    popup: menuPopupDefaults,
    divider: menuDividerDefaults,
    label: menuLabelDefaults,
  },
  navLink: {
    root: navLinkDefaults,
    label: navLinkLabelDefaults,
  },
  table: {
    main: tableDefaults,
    thead: theadDefaults,
    tbody: tbodyDefaults,
    tfoot: tfootDefaults,
    tr: trDefaults,
    th: thDefaults,
    td: tdDefaults,
    caption: captionDefaults,
  },
  avatar: avatarDefaults,
  avatarGroup: avatarGroupDefaults,
  skeleton: skeletonDefaults,
  breadcrumb: {
    main: breadcrumbDefaults,
    list: breadcrumbListDefaults,
    item: breadcrumbItemDefaults,
    separator: breadcrumbSeparatorDefaults,
  },
  segmentedControl: {
    main: segmentedControlDefaults,
    item: segmentedControlItemDefaults,
  },
  accordion: {
    main: accordionDefaults,
    item: accordionItemDefaults,
    summary: accordionSummaryDefaults,
    content: accordionContentDefaults,
    chevron: accordionChevronDefaults,
  },
};