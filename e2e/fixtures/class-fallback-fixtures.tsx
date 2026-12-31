import React from 'react';
import { Card, CardBody, Img, Text, ThemeProvider } from '../../src';
import { COMPONENTS, FLOATING, drawComponent, themeNodeOf } from './catalogue/drawComponent';
import { axesOf, themeNode } from './catalogue/model';
import { namedInUrl } from './sections';

/** The page's `?look=`: every component once without classes and once with each entry of `classes`. */
export type Look = {
  /** sent by the spec, since a class name written out here would get a rule from the fixture stylesheet */
  classes: readonly string[];
  via?: 'className' | 'extraClasses';
  onFill?: boolean;
  /** the open dialogs and popups instead of the components in the page: too slow to open in every variant */
  floating?: boolean;
};

// PopupTrigger renders its child alone and takes no className
const DRAWN = COMPONENTS.filter(name => name !== 'PopupTrigger');

/** A Card whose edge an image touches: the image takes the Card's corners there. */
const MEDIA_CARD = 'Card with an image';
const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=';

/** `{ button: { main: { sm: classes } } }`: the classes on a prop the component has by default. */
function extraClassesFor(name: string, classes: string): Record<string, unknown> {
  const { path, defaults } = themeNode(themeNodeOf(name === MEDIA_CARD ? 'Card' : name));
  const key = Object.keys(defaults).find(k => defaults[k] === true)!;
  return path.split('.').reduceRight<Record<string, unknown>>((inner, part) => ({ [part]: inner }), { [key]: classes });
}

function Cell({ name, variant, classes, via, at }: { name: string; variant: string; classes: string; via?: Look['via']; at: number }) {
  const id = `cf-${name.replace(/ /g, '-')}-${variant}-${at}`;
  const byProvider = via === 'extraClasses' && classes !== '';
  const props = { ...(variant === 'default' ? undefined : { [variant]: true }), className: byProvider ? id : `${id} ${classes}` };
  const drawn = name === MEDIA_CARD
    ? <Card {...props}><Img src={PIXEL} alt="" style={{ height: 60 }} /><CardBody><Text>Harbour at noon</Text></CardBody></Card>
    : drawComponent(name, props, id);
  return (
    <div data-cf={`${name} ${variant}`} data-cf-id={id} data-cf-at={at} style={{ width: 460, overflow: 'clip', display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
      {byProvider ? <ThemeProvider extraClasses={extraClassesFor(name, classes)}>{drawn}</ThemeProvider> : drawn}
    </div>
  );
}

/** Drawn on demand: every component in every variant, once per entry of `classes` (class-fallback.spec.ts). */
export function ClassFallbackFixtures() {
  const param = new URLSearchParams(window.location.search).get('look');
  if (!namedInUrl('ClassFallbackFixtures') || !param) return <section data-testid="class-fallback-section" />;
  const { classes, via, onFill, floating = false } = JSON.parse(param) as Look;
  const drawn = floating ? DRAWN.filter(name => name in FLOATING) : [...DRAWN.filter(name => !(name in FLOATING)), MEDIA_CARD];
  const variantsOf = (name: string) => (floating || name === MEDIA_CARD ? [] : axesOf(themeNodeOf(name)).variants);
  const cells = drawn.flatMap(name => ['default', ...variantsOf(name)].flatMap(variant =>
    ['', ...classes].map((list, at) => <Cell key={`${name}-${variant}-${at}`} name={name} variant={variant} classes={list} via={via} at={at} />)));
  return (
    <section data-testid="class-fallback-section">
      {onFill ? <Card accent filled data-testid="cf-fill">{cells}</Card> : cells}
    </section>
  );
}
