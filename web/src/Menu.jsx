// The menu is the one of every Flisk portal (web/kit, a copy of flisk-sh/portal-template that nobody edits: `bun scripts/kit.ts update`).
// This file only says what is in it for Grow. Nobody signs in here: the account is in the header of flisk.si.
import {useEffect} from 'react';
import {useHotkeys} from '@astryxdesign/core/hooks';
import {BookOpenIcon, HomeIcon, RocketLaunchIcon} from '@heroicons/react/24/outline';
import {Finder} from '../kit/Finder.tsx';
import {listenToLinks} from '../kit/router.ts';

const SOURCE = 'https://github.com/flisk-sh/grow';
// The pages the app draws by itself; every other link loads as usual.
export const isScreen = (path) => /^(\/(lv|hi|uk))?\/(example|p\/[0-9a-f]{12})?$/.test(path);

/** The parts that change: the plan that is open and its steps, or the steps of the example, and the plans seen in this browser. */
export function liveOf({t, pageAt, path, plans, planId, steps, stepsTitle, isMe, hasPlan, cabinet}) {
  const scope = plans.length > 0 ? {label: t('plans'), placeholder: t('plans'), now: plans.some((p) => p.id === planId) ? pageAt('/p/' + planId) : undefined,
    options: plans.map((p) => ({label: p.name, to: pageAt('/p/' + p.id)}))} : undefined;
  const item = (s) => ({label: s.label, to: s.to, picture: s.picture, icon: s.icon});
  return {
    scope,
    first: steps.length ? [{title: stepsTitle ?? t('navThisPlan'), isTitleHidden: !stepsTitle, items: steps.map(item)}] : [],
    menu: [{title: t('navWorkspace'), items: [
      {label: t('navHome'), to: pageAt('/'), picture: 'websites', icon: HomeIcon},
      {label: t('navCabinet'), to: isMe ? path : cabinet, picture: 'library', icon: BookOpenIcon},
      ...(hasPlan ? [{label: t('navExample'), to: pageAt('/example'), picture: 'skills', icon: BookOpenIcon}] : []),
    ]}],
  };
}

export function configOf({t, pageAt}) {
  return {name: 'Grow', slug: 'grow', icon: RocketLaunchIcon, picture: 'grow', menu: [], screens: [],
    create: {label: t('navNew'), to: pageAt('/')}, links: [{label: 'GitHub', href: SOURCE, icon: BookOpenIcon}]};
}

/** Search over the menu, and links that stay in the app. Once on the page: the drawer of a phone draws a second menu. */
export function Search({config, live, isOpen, setIsOpen}) {
  useHotkeys([{keys: 'mod+k', onPress: () => setIsOpen((o) => !o), allowInInputs: true}]);
  useEffect(() => listenToLinks(isScreen), []);
  return <Finder config={config} live={live} isOpen={isOpen} setIsOpen={setIsOpen} />;
}
