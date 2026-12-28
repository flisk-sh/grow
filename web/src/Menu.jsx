// The menu is the one of every Flisk portal (web/kit, a copy of flisk-sh/portal-template that nobody edits: `bun run kit update`).
// This file only says what is in it for Grow. Nobody signs in here: the account is in the header of flisk.si.
import {useEffect} from 'react';
import {useHotkeys} from '@astryxdesign/core/hooks';
import {BookOpenIcon, HomeIcon, RocketLaunchIcon} from '@heroicons/react/24/outline';
import {Finder} from '../kit/Finder.tsx';
import {listenToLinks} from '../kit/router.ts';

const SOURCE = 'https://github.com/flisk-sh/grow';
// The pages the app changes to without loading again: the example and a saved plan, in the language already open. A link to another
// language loads, so that its words come with it. The home page loads too: "New plan" then starts clean, also when it is already open.
export const isScreen = (prefix) => (path) => path.startsWith(prefix + '/') && /^\/(example|p\/[0-9a-f]{12})$/.test(path.slice(prefix.length));

/** The parts that change: the plan that is open and its steps, or the steps of the example, and the plans seen in this browser. */
export function liveOf({t, pageAt, plans, planId, hash, steps, stepsTitle, isMe, hasPlan, cabinet}) {
  // Another plan opens at the step that is open now.
  const planAt = (id) => pageAt('/p/' + id) + (isMe ? '' : hash);
  const scope = plans.length > 0 ? {label: t('plans'), placeholder: t('plans'), now: plans.some((p) => p.id === planId) ? planAt(planId) : undefined,
    options: plans.map((p) => ({label: p.name, to: planAt(p.id)}))} : undefined;
  const item = (s) => ({label: s.label, to: s.to, picture: s.picture, icon: s.icon, signal: s.signal});
  const own = [
    {label: t('navHome'), to: pageAt('/'), picture: 'websites', icon: HomeIcon},
    {label: t('navCabinet'), to: cabinet, picture: 'library', icon: BookOpenIcon},
    ...(hasPlan ? [{label: t('navExample'), to: pageAt('/example'), picture: 'skills', icon: BookOpenIcon}] : []),
  ];
  // What search finds besides the other Flisk sites. Its addresses are whole ones: the search opens nothing else in this tab.
  const found = (group) => (r) => ({id: group + r.to, label: r.label, group, to: r.full ?? r.to, icon: r.icon});
  return {
    scope,
    find: [...steps.map(found(stepsTitle ?? t('navThisPlan'))), ...plans.map((p) => found(t('plans'))({label: p.name, to: pageAt('/p/' + p.id), icon: RocketLaunchIcon})), ...own.map(found(t('navWorkspace')))],
    first: steps.length ? [{title: stepsTitle ?? t('navThisPlan'), isTitleHidden: !stepsTitle, items: steps.map(item)}] : [],
    menu: [{title: t('navWorkspace'), items: own}],
  };
}

export function configOf({t, pageAt}) {
  return {name: 'Grow', slug: 'grow', icon: RocketLaunchIcon, picture: 'grow', menu: [], screens: [],
    create: {label: t('navNew'), to: pageAt('/')}, links: [{label: 'GitHub', href: SOURCE, icon: BookOpenIcon}]};
}

/** Search over the menu, and links that stay in the app. Once on the page: the drawer of a phone draws a second menu. */
export function Search({config, live, prefix, isOpen, setIsOpen}) {
  useHotkeys([{keys: 'mod+k', onPress: () => setIsOpen((o) => !o), allowInInputs: true}]);
  useEffect(() => listenToLinks(isScreen(prefix)), [prefix]);
  return <Finder config={config} live={live} isOpen={isOpen} setIsOpen={setIsOpen} />;
}
