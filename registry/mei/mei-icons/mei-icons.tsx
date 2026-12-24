// MeiUI icons, written from the SVG files. Use one like this: <MCart size={16} color="#A0A0A0" />
import type { SVGProps } from "react";

/** Every SVG prop works too. Without a color, black parts have the color of the text around them. */
export type MIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

// size and color are set as styles, so that they win from the svg rules in shadcn's buttons and menus
function Icon({ size, color, style, ...props }: MIconProps) {
  const named = props["aria-label"] || props["aria-labelledby"];
  return <svg xmlns="http://www.w3.org/2000/svg" width={size ?? 24} height={size ?? 24} role={named ? "img" : undefined} aria-hidden={named ? undefined : true} style={{ width: size, height: size, color, ...style }} {...props} />;
}

function Line(props: MIconProps) {
  return <Icon viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" {...props} />;
}

export function MArrowDown(props: MIconProps) {
  return <Line {...props}><path d="M12 4.5v15M5.5 13l6.5 6.5 6.5-6.5"/></Line>;
}

export function MArrowDownLeft(props: MIconProps) {
  return <Line {...props}><path d="M17.5 6.5l-11 11M6.5 8.5v9h9"/></Line>;
}

export function MArrowDownRight(props: MIconProps) {
  return <Line {...props}><path d="M6.5 6.5l11 11M17.5 8.5v9h-9"/></Line>;
}

export function MArrowLeft(props: MIconProps) {
  return <Line {...props}><path d="M19.5 12h-15M11 5.5L4.5 12l6.5 6.5"/></Line>;
}

export function MArrowRight(props: MIconProps) {
  return <Line {...props}><path d="M4.5 12h15M13 5.5l6.5 6.5-6.5 6.5"/></Line>;
}

export function MArrowRightLeft(props: MIconProps) {
  return <Line {...props}><path d="M4 8.25h15.5M15.75 4.5l3.75 3.75L15.75 12M20 15.75H4.5M8.25 12L4.5 15.75l3.75 3.75"/></Line>;
}

export function MArrowUp(props: MIconProps) {
  return <Line {...props}><path d="M12 19.5v-15M5.5 11L12 4.5l6.5 6.5"/></Line>;
}

export function MArrowUpLeft(props: MIconProps) {
  return <Line {...props}><path d="M17.5 17.5l-11-11M15.5 6.5h-9v9"/></Line>;
}

export function MArrowUpRight(props: MIconProps) {
  return <Line {...props}><path d="M6.5 17.5l11-11M8.5 6.5h9v9"/></Line>;
}

export function MAtSign(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="3.75"/><path d="M15.75 8.25v5a2.625 2.625 0 0 0 5.25 0V12a9 9 0 1 0-3.6 7.2"/></Line>;
}

export function MBag(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5.6 8h12.8a1.5 1.5 0 0 1 1.5 1.4l.8 8.4a2.5 2.5 0 0 1-2.5 2.7H5.8a2.5 2.5 0 0 1-2.5-2.7l.8-8.4A1.5 1.5 0 0 1 5.6 8z"/><path d="M8.5 11.25V7a3.5 3.5 0 0 1 7 0v4.25"/></Line>;
}

export function MBattery(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="2.5" y="7" width="16.5" height="10" rx="3"/><path d="M6.5 10.5v3M10 10.5v3M21.75 10.75v2.5"/></Line>;
}

export function MBell(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M6 10a6 6 0 0 1 12 0c0 3.2.9 4.7 1.8 5.7.6.7.1 1.8-.8 1.8H5c-.9 0-1.4-1.1-.8-1.8C5.1 14.7 6 13.2 6 10z"/><path d="M9.8 20.5a2.6 2.6 0 0 0 4.4 0M12 4V2.5"/></Line>;
}

export function MBellDot(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12 4A6 6 0 0 0 6 10c0 3.2-.9 4.7-1.8 5.7-.6.7-.1 1.8.8 1.8h14c.9 0 1.4-1.1.8-1.8-.8-.9-1.6-2.2-1.76-4.7"/><path d="M9.8 20.5a2.6 2.6 0 0 0 4.4 0M12 4V2.5"/><circle fill="currentColor" stroke="none" cx="18.25" cy="5.25" r="3"/></Line>;
}

export function MBellPlus(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12 4A6 6 0 0 0 6 10c0 3.2-.9 4.7-1.8 5.7-.6.7-.1 1.8.8 1.8h14c.9 0 1.4-1.1.8-1.8-.8-.9-1.6-2.2-1.76-4.7"/><path d="M9.8 20.5a2.6 2.6 0 0 0 4.4 0M12 4V2.5"/><path d="M18.25 2.75v5.5M15.5 5.5H21"/></Line>;
}

export function MBolt(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12.6 3.2L4.9 12.6a1 1 0 0 0 .8 1.65H11l-.9 6.2c-.1.6.6.9 1 .4l7.9-9.45a1 1 0 0 0-.8-1.65H12.7l.9-6.2c.1-.6-.6-.9-1-.35z"/></Line>;
}

export function MBookUser(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5 5.5A2.5 2.5 0 0 1 7.5 3H17a2.5 2.5 0 0 1 2.5 2.5v13A2.5 2.5 0 0 1 17 21H7.5A2.5 2.5 0 0 1 5 18.5z"/><circle cx="12.5" cy="9.25" r="2.25"/><path d="M9 16.5c.3-1.9 1.7-2.9 3.5-2.9s3.2 1 3.5 2.9M3.25 8.5H6.5M3.25 15.5H6.5"/></Line>;
}

export function MBookmark(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M6 6a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v13.6c0 .9-1 1.4-1.7.8L12 17l-4.3 3.4c-.7.6-1.7.1-1.7-.8z"/></Line>;
}

export function MBrain(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12 5.5a2.75 2.75 0 0 0-5.4-.7 3 3 0 0 0-2.3 3.8 3.3 3.3 0 0 0-.7 5A3.2 3.2 0 0 0 6 18.3 3 3 0 0 0 12 18z"/><path fill="currentColor" fillOpacity=".18" d="M12 5.5a2.75 2.75 0 0 1 5.4-.7 3 3 0 0 1 2.3 3.8 3.3 3.3 0 0 1 .7 5 3.2 3.2 0 0 1-2.4 4.7A3 3 0 0 1 12 18z"/><path d="M6.75 10.75a2.6 2.6 0 0 0 2.5-2.25M6.75 15.25c.2-1.4 1.2-2.3 2.6-2.3M17.25 10.75a2.6 2.6 0 0 1-2.5-2.25M17.25 15.25c-.2-1.4-1.2-2.3-2.6-2.3"/></Line>;
}

export function MBug(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12 20.5A5.5 5.5 0 0 1 6.5 15v-3.5a3 3 0 0 1 3-3h5a3 3 0 0 1 3 3V15a5.5 5.5 0 0 1-5.5 5.5z"/><path d="M6.5 14H3M6.7 10.6L4.6 9.9A2 2 0 0 1 3.3 8V7M7.1 17.4l-1.8.7A2 2 0 0 0 4 20v.5M17.3 10.6l2.1-.7A2 2 0 0 0 20.7 8V7M9 8.5V8a3 3 0 0 1 6 0v.5M9.6 5.9L8 3.75M14.4 5.9L16 3.75M17.5 14H21M16.9 17.4l1.8.7A2 2 0 0 1 20 20v.5M12 20.5v-7"/></Line>;
}

export function MBugOff(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" stroke="none" d="M6.5 9.3V15a5.5 5.5 0 0 0 9.5 3.8z"/><path fill="currentColor" fillOpacity=".18" stroke="none" d="M12.5 8.5h2a3 3 0 0 1 3 3v2z"/><path d="M3.5 3.5l17 17M6.5 9.5V15a5.5 5.5 0 0 0 9.5 3.8M12.5 8.5h2a3 3 0 0 1 3 3v2.5H21M10.6 5.35A3 3 0 0 1 15 8v.5M14.4 5.9L16 3.75M6.5 14H3M7.1 17.4l-1.8.7A2 2 0 0 0 4 20v.5M6.5 10.5l-1.9-.6A2 2 0 0 1 3.3 8.2M17.3 10.6l2.1-.7A2 2 0 0 0 20.7 8V7"/></Line>;
}

export function MBugPlay(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" stroke="none" d="M17.5 11.5a3 3 0 0 0-3-3h-5a3 3 0 0 0-3 3V15a5.5 5.5 0 0 0 5 5.47V14.5a3 3 0 0 1 3-3z"/><path d="M17.5 11.5a3 3 0 0 0-3-3h-5a3 3 0 0 0-3 3V15a5.5 5.5 0 0 0 5 5.47M6.5 14H3M6.7 10.6L4.6 9.9A2 2 0 0 1 3.3 8V7M7.1 17.4l-1.8.7A2 2 0 0 0 4 20v.5M17.3 10.6l2.1-.7A2 2 0 0 0 20.7 8V7M9 8.5V8a3 3 0 0 1 6 0v.5M9.6 5.9L8 3.75M14.4 5.9L16 3.75"/><path fill="currentColor" fillOpacity=".18" d="M14.75 14.9c0-.9 1-1.4 1.7-1l4.4 2.65a1.1 1.1 0 0 1 0 1.9l-4.4 2.65c-.7.4-1.7-.1-1.7-1z"/></Line>;
}

export function MBugStop(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" stroke="none" d="M17.5 11.5a3 3 0 0 0-3-3h-5a3 3 0 0 0-3 3V15a5.5 5.5 0 0 0 5 5.47V14.5a3 3 0 0 1 3-3z"/><path d="M17.5 11.5a3 3 0 0 0-3-3h-5a3 3 0 0 0-3 3V15a5.5 5.5 0 0 0 5 5.47M6.5 14H3M6.7 10.6L4.6 9.9A2 2 0 0 1 3.3 8V7M7.1 17.4l-1.8.7A2 2 0 0 0 4 20v.5M17.3 10.6l2.1-.7A2 2 0 0 0 20.7 8V7M9 8.5V8a3 3 0 0 1 6 0v.5M9.6 5.9L8 3.75M14.4 5.9L16 3.75"/><rect fill="currentColor" fillOpacity=".18" x="14.5" y="14.25" width="6.5" height="6.5" rx="1.75"/></Line>;
}

export function MBugX(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" stroke="none" d="M17.5 11.5a3 3 0 0 0-3-3h-5a3 3 0 0 0-3 3V15a5.5 5.5 0 0 0 5 5.47V14.5a3 3 0 0 1 3-3z"/><path d="M17.5 11.5a3 3 0 0 0-3-3h-5a3 3 0 0 0-3 3V15a5.5 5.5 0 0 0 5 5.47M6.5 14H3M6.7 10.6L4.6 9.9A2 2 0 0 1 3.3 8V7M7.1 17.4l-1.8.7A2 2 0 0 0 4 20v.5M17.3 10.6l2.1-.7A2 2 0 0 0 20.7 8V7M9 8.5V8a3 3 0 0 1 6 0v.5M9.6 5.9L8 3.75M14.4 5.9L16 3.75"/><path d="M15 14.75l5.5 5.5M20.5 14.75l-5.5 5.5"/></Line>;
}

export function MCalendar(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3.5" y="5" width="17" height="15.5" rx="3.5"/><path d="M3.5 10.5h17M8 2.75V6.5M16 2.75V6.5"/><path strokeWidth="2.25" d="M8 15.25h.01M12 15.25h.01M16 15.25h.01"/></Line>;
}

export function MCamera(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M3 9.5a3 3 0 0 1 3-3h1.2a2 2 0 0 0 1.7-1l.3-.5a2 2 0 0 1 1.7-1h2.2a2 2 0 0 1 1.7 1l.3.5a2 2 0 0 0 1.7 1H18a3 3 0 0 1 3 3V17a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z"/><circle cx="12" cy="13" r="3.5"/></Line>;
}

export function MCart(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5.8 7h13.4a1.6 1.6 0 0 1 1.6 2l-1.4 5.3a2.5 2.5 0 0 1-2.4 1.9H9.7a2.5 2.5 0 0 1-2.4-2z"/><path d="M2.5 3.5h1.2a1.6 1.6 0 0 1 1.6 1.3L5.8 7"/><path strokeWidth="2.75" d="M10 20.25h.01M16.5 20.25h.01"/></Line>;
}

export function MChart(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3.5" y="12" width="4.5" height="8.5" rx="1.5"/><rect fill="currentColor" fillOpacity=".18" x="9.75" y="3.5" width="4.5" height="17" rx="1.5"/><rect fill="currentColor" fillOpacity=".18" x="16" y="8" width="4.5" height="12.5" rx="1.5"/></Line>;
}

export function MCheck(props: MIconProps) {
  return <Line {...props}><path d="M5 12.5L9.5 17 19 7.5"/></Line>;
}

export function MCheckCircle(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><path d="M8 12.3l2.7 2.7L16 9.6"/></Line>;
}

export function MChevronLeft(props: MIconProps) {
  return <Line {...props}><path d="M14.75 5.5L8.25 12l6.5 6.5"/></Line>;
}

export function MChevronLeftRight(props: MIconProps) {
  return <Line {...props}><path d="M8.5 6.5L3 12l5.5 5.5M15.5 6.5L21 12l-5.5 5.5"/></Line>;
}

export function MChevronRight(props: MIconProps) {
  return <Line {...props}><path d="M9.25 5.5l6.5 6.5-6.5 6.5"/></Line>;
}

export function MClock(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.3 2"/></Line>;
}

export function MClose(props: MIconProps) {
  return <Line {...props}><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></Line>;
}

export function MCloud(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M7 19a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.5 1.2A3.9 3.9 0 0 1 17.5 19z"/></Line>;
}

export function MCode(props: MIconProps) {
  return <Line {...props}><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4.5l-3 15"/></Line>;
}

export function MCoffee(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M4 9h12.5v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16.5 10.5h1.25a2.75 2.75 0 0 1 0 5.5H16.4M8 3.25v2.5M12.5 3.25v2.5"/></Line>;
}

export function MCompass(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><path d="M15.9 8.1l-2.1 5a1.3 1.3 0 0 1-.7.7l-5 2.1 2.1-5a1.3 1.3 0 0 1 .7-.7z"/></Line>;
}

export function MCopy(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="8.5" y="8.5" width="12" height="12" rx="3"/><path d="M5.5 15.5a2 2 0 0 1-2-2v-7a3 3 0 0 1 3-3h7a2 2 0 0 1 2 2"/></Line>;
}

export function MCPU(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="5.5" y="5.5" width="13" height="13" rx="3"/><rect x="9.25" y="9.25" width="5.5" height="5.5" rx="1.25"/><path d="M9 5.5V3M15 5.5V3M9 21v-2.5M15 21v-2.5M5.5 9H3M5.5 15H3M21 9h-2.5M21 15h-2.5"/></Line>;
}

export function MCreditCard(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="2.5" y="5" width="19" height="14" rx="3.5"/><path d="M2.5 10h19M6.5 15h3"/></Line>;
}

export function MCrown(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M3.6 8.3c-.1-.8.8-1.3 1.4-.8l3 2.6 3.2-5.2a1 1 0 0 1 1.6 0l3.2 5.2 3-2.6c.6-.5 1.5 0 1.4.8l-1.3 8.5a2 2 0 0 1-2 1.7H6.9a2 2 0 0 1-2-1.7z"/></Line>;
}

export function MCube(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12.9 3.4l6.3 3.5a1.8 1.8 0 0 1 .9 1.6v7a1.8 1.8 0 0 1-.9 1.6l-6.3 3.6a1.8 1.8 0 0 1-1.8 0l-6.3-3.6a1.8 1.8 0 0 1-.9-1.6v-7a1.8 1.8 0 0 1 .9-1.6l6.3-3.5a1.8 1.8 0 0 1 1.8 0z"/><path d="M4.3 7.6l7.7 4.4 7.7-4.4M12 12v8.9"/></Line>;
}

export function MDesktop(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="2.75" y="4" width="18.5" height="12.5" rx="3"/><path d="M12 16.5v4M8 20.5h8"/></Line>;
}

export function MDotCircle(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><circle fill="currentColor" stroke="none" cx="12" cy="12" r="3"/></Line>;
}

export function MDownload(props: MIconProps) {
  return <Line {...props}><path d="M4 15.5V17a3.5 3.5 0 0 0 3.5 3.5h9A3.5 3.5 0 0 0 20 17v-1.5"/><path d="M12 3.5v11M7.75 10.25L12 14.5l4.25-4.25"/></Line>;
}

export function MDrop(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12 3c3.6 4 6.5 7.2 6.5 11a6.5 6.5 0 0 1-13 0C5.5 10.2 8.4 7 12 3z"/><path d="M12 17.25a3.25 3.25 0 0 1-3.25-3.25"/></Line>;
}

export function MEye(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M2.5 12C4.3 8 7.8 5.5 12 5.5s7.7 2.5 9.5 6.5c-1.8 4-5.3 6.5-9.5 6.5S4.3 16 2.5 12z"/><circle cx="12" cy="12" r="3"/></Line>;
}

export function MEyeOff(props: MIconProps) {
  return <Line {...props}><path d="M3 9.75C4.9 13.2 8.2 15 12 15s7.1-1.8 9-5.25M12 15v3.25M6.5 13.4l-1.9 2.6M17.5 13.4l1.9 2.6"/></Line>;
}

export function MFastForwardLeft(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M21 7.4c0-1.2-1.3-1.9-2.3-1.2l-6 4.55a1.55 1.55 0 0 0 0 2.5l6 4.55c1 .7 2.3 0 2.3-1.2z"/><path fill="currentColor" fillOpacity=".18" d="M11.9 7.4c0-1.2-1.3-1.9-2.3-1.2l-6 4.55a1.55 1.55 0 0 0 0 2.5l6 4.55c1 .7 2.3 0 2.3-1.2z"/></Line>;
}

export function MFastForwardRight(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M3 7.4c0-1.2 1.3-1.9 2.3-1.2l6 4.55a1.55 1.55 0 0 1 0 2.5l-6 4.55c-1 .7-2.3 0-2.3-1.2z"/><path fill="currentColor" fillOpacity=".18" d="M12.1 7.4c0-1.2 1.3-1.9 2.3-1.2l6 4.55a1.55 1.55 0 0 1 0 2.5l-6 4.55c-1 .7-2.3 0-2.3-1.2z"/></Line>;
}

export function MFile(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5 6a3 3 0 0 1 3-3h5.5L19 8.5V18a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z"/><path d="M13.5 3v3.5a2 2 0 0 0 2 2H19M9 13h6M9 16.75h3.5"/></Line>;
}

export function MFilter(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M4.7 4.5h14.6A1.5 1.5 0 0 1 20.4 7l-5.9 6.4v4a2 2 0 0 1-.9 1.7L11 20.8a1 1 0 0 1-1.5-.9v-6.5L3.6 7a1.5 1.5 0 0 1 1.1-2.5z"/></Line>;
}

export function MFlag(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5 4.5c4.5-2.5 8 2.2 14 0V14c-6 2.2-9.5-2.5-14 0"/><path d="M5 21V4.5"/></Line>;
}

export function MFlame(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12.2 3c.3 3.4 6.3 5.6 6.3 11.2a6.5 6.5 0 0 1-13 0c0-2.3 1-3.9 2.3-5 .3 1.4 1 2.2 1.9 2.5-.3-3.5.6-6.5 2.5-8.7z"/></Line>;
}

export function MFolder(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M3 7.5a3 3 0 0 1 3-3h3a3 3 0 0 1 2.3 1.1L12.5 7H18a3 3 0 0 1 3 3v6.5a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z"/><path d="M3 11.25h18"/></Line>;
}

export function MGalleryVertical(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3.5" y="6.5" width="17" height="11" rx="3"/><path d="M5.5 3h13M5.5 21h13"/></Line>;
}

export function MGauge(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5.3 19a9.25 9.25 0 1 1 13.4 0z"/><path d="M12 13.75L15.75 9.25"/><path strokeWidth="3.25" d="M12 13.75h.01"/></Line>;
}

export function MGift(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5 12.5v5a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-5"/><rect x="3.5" y="8" width="17" height="4.5" rx="1.5"/><path d="M12 8v12.5M12 8C10.5 4 6.5 2.8 6.5 5.6 6.5 7.3 8.5 8 12 8zM12 8c1.5-4 5.5-5.2 5.5-2.4C17.5 7.3 15.5 8 12 8z"/></Line>;
}

export function MGlobe(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3z"/></Line>;
}

export function MGrid(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3.5" y="3.5" width="7" height="7" rx="2.25"/><rect x="13.5" y="3.5" width="7" height="7" rx="2.25"/><rect x="3.5" y="13.5" width="7" height="7" rx="2.25"/><rect fill="currentColor" fillOpacity=".18" x="13.5" y="13.5" width="7" height="7" rx="2.25"/></Line>;
}

export function MHatGlasses(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M6 11.25l1.2-5.4a2.4 2.4 0 0 1 3.2-1.7l.9.35a2 2 0 0 0 1.4 0l.9-.35a2.4 2.4 0 0 1 3.2 1.7l1.2 5.4z"/><path d="M2.75 11.25h18.5M10 16.6a2.6 2.6 0 0 1 4 0"/><circle fill="currentColor" fillOpacity=".18" cx="7" cy="17.25" r="3"/><circle fill="currentColor" fillOpacity=".18" cx="17" cy="17.25" r="3"/></Line>;
}

export function MHeadphones(props: MIconProps) {
  return <Line {...props}><path d="M3.5 16v-4a8.5 8.5 0 0 1 17 0v4"/><rect fill="currentColor" fillOpacity=".18" x="3.5" y="14" width="4.5" height="6.5" rx="2"/><rect fill="currentColor" fillOpacity=".18" x="16" y="14" width="4.5" height="6.5" rx="2"/></Line>;
}

export function MHeadphonesOff(props: MIconProps) {
  return <Line {...props}><path d="M3.5 3.5l17 17M7.6 4.73A8.5 8.5 0 0 1 20.5 12v5.1M4.73 7.6A8.5 8.5 0 0 0 3.5 12v4M20.5 14H18"/><rect fill="currentColor" fillOpacity=".18" x="3.5" y="14" width="4.5" height="6.5" rx="2"/></Line>;
}

export function MHeart(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12 20.3C6 16.4 3 13 3 9.2a5 5 0 0 1 9-2.9 5 5 0 0 1 9 2.9c0 3.8-3 7.2-9 11.1z"/></Line>;
}

export function MHome(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M4 10.6l6.7-6a2 2 0 0 1 2.6 0l6.7 6V18a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18z"/><path d="M9.5 20.5V16a2.5 2.5 0 0 1 5 0v4.5"/></Line>;
}

export function MHourglass(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M7 3.25V6.6a3 3 0 0 0 1 2.2L11.2 12 8 15.2a3 3 0 0 0-1 2.2v3.35h10V17.4a3 3 0 0 0-1-2.2L12.8 12 16 8.8a3 3 0 0 0 1-2.2V3.25z"/><path d="M5.25 3.25h13.5M5.25 20.75h13.5"/></Line>;
}

export function MImage(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3" y="4" width="18" height="16" rx="4"/><circle cx="8.5" cy="9" r="1.5"/><path d="M3.5 17l4.3-4a2.5 2.5 0 0 1 3.4 0l6 5.8M14.2 15.7l1.7-1.6a2.5 2.5 0 0 1 3.4 0l1.4 1.3"/></Line>;
}

export function MInfo(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><path d="M12 11.25V16"/><path strokeWidth="2.5" d="M12 8h.01"/></Line>;
}

export function MKey(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="8" cy="16" r="4.5"/><path d="M11.2 12.8L20 4M16.25 7.75l3 3"/></Line>;
}

export function MKeyboard(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="2.5" y="6" width="19" height="12.5" rx="3"/><path strokeWidth="2" d="M6.5 10.25h.01M9.25 10.25h.01M12 10.25h.01M14.75 10.25h.01M17.5 10.25h.01"/><path d="M8.5 14.5h7"/></Line>;
}

export function MLaptop(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="4.5" y="4.5" width="15" height="11" rx="2.5"/><path d="M2.5 19h19"/></Line>;
}

export function MLayers(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M11.1 3.2a2 2 0 0 1 1.8 0l7.4 3.9a1 1 0 0 1 0 1.8l-7.4 3.9a2 2 0 0 1-1.8 0L3.7 8.9a1 1 0 0 1 0-1.8z"/><path d="M3.5 12.5l7.6 4a2 2 0 0 0 1.8 0l7.6-4M3.5 16.5l7.6 4a2 2 0 0 0 1.8 0l7.6-4"/></Line>;
}

export function MLeaf(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M6.2 17.8C2.5 11 8 4.5 20 4c-.5 12-7 17.5-13.8 13.8z"/><path d="M4 20l10-10"/></Line>;
}

export function MLink(props: MIconProps) {
  return <Line {...props}><path d="M10 14a4 4 0 0 0 5.7 0l3.6-3.6a4 4 0 0 0-5.7-5.7l-1.2 1.2M14 10a4 4 0 0 0-5.7 0l-3.6 3.6a4 4 0 0 0 5.7 5.7l1.2-1.2"/></Line>;
}

export function MLock(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="4.5" y="10.5" width="15" height="10.5" rx="3.25"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5M12 14.75v2"/></Line>;
}

export function MLogOut(props: MIconProps) {
  return <Line {...props}><path d="M14 4.5H7.5a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3H14"/><path d="M10.5 12h10M17 8.5l3.5 3.5-3.5 3.5"/></Line>;
}

export function MMail(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3" y="5" width="18" height="14" rx="3.5"/><path d="M3.75 7.5l6.5 4.9a2.8 2.8 0 0 0 3.5 0l6.5-4.9"/></Line>;
}

export function MMapPin(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12 21.25c-4.7-4.3-7-7.8-7-11.1a7 7 0 0 1 14 0c0 3.3-2.3 6.8-7 11.1z"/><circle cx="12" cy="10" r="2.5"/></Line>;
}

export function MMaximize(props: MIconProps) {
  return <Line {...props}><path d="M8.5 3.75H6.75a3 3 0 0 0-3 3V8.5M15.5 3.75h1.75a3 3 0 0 1 3 3V8.5M20.25 15.5v1.75a3 3 0 0 1-3 3H15.5M8.5 20.25H6.75a3 3 0 0 1-3-3V15.5"/></Line>;
}

export function MMenu(props: MIconProps) {
  return <Line {...props}><path d="M4 7h16M4 12h16M4 17h10"/></Line>;
}

export function MMessage(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12 4c5 0 9 3.3 9 7.6s-4 7.6-9 7.6a10.6 10.6 0 0 1-3-.4l-4.1 1.8c-.6.3-1.3-.3-1.1-1l.9-3A7 7 0 0 1 3 11.6C3 7.3 7 4 12 4z"/><path strokeWidth="2.25" d="M8.25 11.75h.01M12 11.75h.01M15.75 11.75h.01"/></Line>;
}

export function MMessageSquare(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M6.5 4h11A3.5 3.5 0 0 1 21 7.5v6a3.5 3.5 0 0 1-3.5 3.5H11l-4.3 3.5c-.7.5-1.7.1-1.7-.8v-3A3.5 3.5 0 0 1 3 13.5v-6A3.5 3.5 0 0 1 6.5 4z"/><path d="M8 8.75h8M8 12.25h5"/></Line>;
}

export function MMic(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="8.5" y="2.75" width="7" height="12" rx="3.5"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5v2.75"/></Line>;
}

export function MMinimize(props: MIconProps) {
  return <Line {...props}><path d="M8.75 3.75V6A2.75 2.75 0 0 1 6 8.75H3.75M15.25 3.75V6A2.75 2.75 0 0 0 18 8.75h2.25M20.25 15.25H18A2.75 2.75 0 0 0 15.25 18v2.25M8.75 20.25V18A2.75 2.75 0 0 0 6 15.25H3.75"/></Line>;
}

export function MMoon(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M20.5 14.3A8.75 8.75 0 1 1 9.7 3.5a7 7 0 0 0 10.8 10.8z"/></Line>;
}

export function MMousePointer(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5.6 4.3l13.9 5.1c.9.3.9 1.6 0 1.9L14 13a1.6 1.6 0 0 0-1 1l-1.7 5.5c-.3.9-1.6.9-1.9 0L4.3 5.6c-.3-.8.5-1.6 1.3-1.3z"/></Line>;
}

export function MMousePointerClick(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M10.3 9.3l9.9 3.6c.8.3.8 1.5 0 1.8l-3.7 1.2a1 1 0 0 0-.6.6l-1.2 3.7c-.3.8-1.5.8-1.8 0L9.3 10.3c-.3-.6.4-1.3 1-1z"/><path d="M9 3v2.5M3 9h2.5M4.75 4.75l1.8 1.8M13.25 4.75l-1.8 1.8M4.75 13.25l1.8-1.8"/></Line>;
}

export function MMusic(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="6.5" cy="17.5" r="3"/><circle fill="currentColor" fillOpacity=".18" cx="17" cy="15.5" r="3"/><path d="M9.5 17.5V7.3a2 2 0 0 1 1.6-2l6.5-1.3A2 2 0 0 1 20 6v9.5M9.5 10.5L20 8.4"/></Line>;
}

export function MMusicX(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="7" cy="17" r="3.25"/><path d="M10.25 17V6.8a2 2 0 0 1 1.6-2l6.3-1.25A1.5 1.5 0 0 1 20 5v5M10.25 10L20 8.05M15.5 14l5 5M20.5 14l-5 5"/></Line>;
}

export function MPackage(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M4 8.5h16v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/><path d="M4 8.5l1.9-3.6a2.6 2.6 0 0 1 2.3-1.4h7.6a2.6 2.6 0 0 1 2.3 1.4L20 8.5M12 3.5v5M9.5 12.5h5"/></Line>;
}

export function MPanelLeft(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" stroke="none" d="M9.25 4H7a4 4 0 0 0-4 4v8a4 4 0 0 0 4 4h2.25z"/><rect x="3" y="4" width="18" height="16" rx="4"/><path d="M9.25 4v16"/></Line>;
}

export function MPause(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="5.5" y="4" width="4.5" height="16" rx="1.75"/><rect fill="currentColor" fillOpacity=".18" x="14" y="4" width="4.5" height="16" rx="1.75"/></Line>;
}

export function MPencil(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M15.2 4.8a2.83 2.83 0 0 1 4 4L9 19l-5 1 1-5z"/><path d="M12.75 7.25l4 4"/></Line>;
}

export function MPhone(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="6.5" y="2.5" width="11" height="19" rx="3"/><path d="M10.75 18h2.5"/></Line>;
}

export function MPictureInPicture(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" stroke="none" d="M21 10V8a3.5 3.5 0 0 0-3.5-3.5h-11A3.5 3.5 0 0 0 3 8v8a3.5 3.5 0 0 0 3.5 3.5h3V13a3 3 0 0 1 3-3z"/><path d="M21 10V8a3.5 3.5 0 0 0-3.5-3.5h-11A3.5 3.5 0 0 0 3 8v8a3.5 3.5 0 0 0 3.5 3.5h3"/><rect fill="currentColor" fillOpacity=".18" x="12.5" y="13" width="8.75" height="6.75" rx="2"/></Line>;
}

export function MPlay(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M7 5.6c0-1.6 1.7-2.5 3-1.7l9.6 6.4a2 2 0 0 1 0 3.4L10 20.1c-1.3.8-3-.1-3-1.7z"/></Line>;
}

export function MPlus(props: MIconProps) {
  return <Line {...props}><path d="M12 5v14M5 12h14"/></Line>;
}

export function MPower(props: MIconProps) {
  return <Line {...props}><path d="M12 3v8.5M7 6.2a8 8 0 1 0 10 0"/></Line>;
}

export function MRefresh(props: MIconProps) {
  return <Line {...props}><path d="M20 11a8 8 0 0 0-14.3-4L4 9M4 4.5V9h4.5M4 13a8 8 0 0 0 14.3 4l1.7-2M20 19.5V15h-4.5"/></Line>;
}

export function MRSS(props: MIconProps) {
  return <Line {...props}><path d="M4.5 11a8.5 8.5 0 0 1 8.5 8.5M4.5 4.5a15 15 0 0 1 15 15"/><circle fill="currentColor" fillOpacity=".18" cx="6" cy="18" r="1.5"/></Line>;
}

export function MSearch(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="10.75" cy="10.75" r="6.75"/><path d="M20.5 20.5l-4.9-4.9"/></Line>;
}

export function MSend(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M20.8 4.6L14.9 20a1.2 1.2 0 0 1-2.2.1l-2.9-5.9-5.9-2.9A1.2 1.2 0 0 1 4 9.1l15.4-5.9a1.1 1.1 0 0 1 1.4 1.4z"/><path d="M9.8 14.2l4.2-4.2"/></Line>;
}

export function MSettings(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M15.06 4.61A3.4 3.4 0 0 1 19.39 8.94A3.4 3.4 0 0 1 19.39 15.06A3.4 3.4 0 0 1 15.06 19.39A3.4 3.4 0 0 1 8.94 19.39A3.4 3.4 0 0 1 4.61 15.06A3.4 3.4 0 0 1 4.61 8.94A3.4 3.4 0 0 1 8.94 4.61A3.4 3.4 0 0 1 15.06 4.61z"/><circle cx="12" cy="12" r="2.75"/></Line>;
}

export function MShapes(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M11.1 3.7a1.1 1.1 0 0 1 1.8 0l3.2 4.9a1.1 1.1 0 0 1-.9 1.7H8.8a1.1 1.1 0 0 1-.9-1.7z"/><rect fill="currentColor" fillOpacity=".18" x="3.5" y="13.75" width="6.75" height="6.75" rx="1.75"/><circle fill="currentColor" fillOpacity=".18" cx="17" cy="17.1" r="3.5"/></Line>;
}

export function MShare(props: MIconProps) {
  return <Line {...props}><path d="M8.7 10.6l6.1-3.4M8.7 13.4l6.1 3.4"/><circle fill="currentColor" fillOpacity=".18" cx="6" cy="12" r="3"/><circle fill="currentColor" fillOpacity=".18" cx="17.5" cy="5.75" r="3"/><circle fill="currentColor" fillOpacity=".18" cx="17.5" cy="18.25" r="3"/></Line>;
}

export function MShield(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M11.3 3.2a2 2 0 0 1 1.4 0l6 2.2A2 2 0 0 1 20 7.3V12c0 4.4-3.2 7.4-8 9-4.8-1.6-8-4.6-8-9V7.3a2 2 0 0 1 1.3-1.9z"/><path d="M8.75 11.9l2.3 2.3 4.2-4.2"/></Line>;
}

export function MSliders(props: MIconProps) {
  return <Line {...props}><path d="M3.5 7.5h6M15.5 7.5h5M3.5 16.5h3M12.5 16.5h8"/><circle fill="currentColor" fillOpacity=".18" cx="12.5" cy="7.5" r="3"/><circle fill="currentColor" fillOpacity=".18" cx="9.5" cy="16.5" r="3"/></Line>;
}

export function MSparkles(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M10 4.5c.7 4.6 2.4 6.3 7 7-4.6.7-6.3 2.4-7 7-.7-4.6-2.4-6.3-7-7 4.6-.7 6.3-2.4 7-7z"/><path d="M18.5 3v4M16.5 5h4M18.75 17.25v3.5M17 19h3.5"/></Line>;
}

export function MSquare(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="4" y="4" width="16" height="16" rx="4"/></Line>;
}

export function MStar(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12 3.3L14.76 8.9L20.94 9.8L16.47 14.15L17.53 20.3L12 17.4L6.47 20.3L7.53 14.15L3.06 9.8L9.24 8.9z"/></Line>;
}

export function MSubtitle(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3" y="5" width="18" height="14" rx="3.5"/><path d="M6.75 11.5h3M12.75 11.5h4.5M6.75 15h5.5M15.25 15h2"/></Line>;
}

export function MSun(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="4.25"/><path d="M12 4.6L12 2.75M17.23 6.77L18.54 5.46M19.4 12L21.25 12M17.23 17.23L18.54 18.54M12 19.4L12 21.25M6.77 17.23L5.46 18.54M4.6 12L2.75 12M6.77 6.77L5.46 5.46"/></Line>;
}

export function MTag(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M3.5 5.5a2 2 0 0 1 2-2h5.7a3 3 0 0 1 2.1.9l6.6 6.6a2.5 2.5 0 0 1 0 3.5l-5.4 5.4a2.5 2.5 0 0 1-3.5 0l-6.6-6.6a3 3 0 0 1-.9-2.1z"/><path strokeWidth="2.75" d="M8.25 8.25h.01"/></Line>;
}

export function MTerminal(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3" y="4" width="18" height="16" rx="4"/><path d="M7.5 9l3 3-3 3M13 15h3.5"/></Line>;
}

export function MText(props: MIconProps) {
  return <Line {...props}><path d="M4 5.5h16M4 9.85h11M4 14.15h16M4 18.5h7"/></Line>;
}

export function MTrash(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5.5 7l.8 10.7a3 3 0 0 0 3 2.8h5.4a3 3 0 0 0 3-2.8L18.5 7"/><path d="M3.5 7h17M9 6.5l.4-1.6a2 2 0 0 1 1.9-1.4h1.4a2 2 0 0 1 1.9 1.4l.4 1.6M10 11.5V16M14 11.5V16"/></Line>;
}

export function MUnlock(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="4.5" y="10.5" width="15" height="10.5" rx="3.25"/><path d="M8 10.5V7a4 4 0 0 1 7.7-1.5M12 14.75v2"/></Line>;
}

export function MUpload(props: MIconProps) {
  return <Line {...props}><path d="M4 15.5V17a3.5 3.5 0 0 0 3.5 3.5h9A3.5 3.5 0 0 0 20 17v-1.5"/><path d="M12 14.5v-11M7.75 7.75L12 3.5l4.25 4.25"/></Line>;
}

export function MUser(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="8" r="4.25"/><path fill="currentColor" fillOpacity=".18" d="M4.6 20.5C4.2 20.5 4 20.3 4 20c.6-3.6 3.9-5.5 8-5.5s7.4 1.9 8 5.5c0 .3-.2.5-.6.5z"/></Line>;
}

export function MUserMinus(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="9.5" cy="8" r="4"/><path fill="currentColor" fillOpacity=".18" d="M2.85 20.25c-.4 0-.6-.2-.6-.5.5-3.3 3.5-5 7.25-5s6.75 1.7 7.25 5c0 .3-.2.5-.6.5z"/><path d="M15.75 11h6"/></Line>;
}

export function MUserPen(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="10" cy="8" r="4"/><path fill="currentColor" fillOpacity=".18" stroke="none" d="M11.2 14.55a13 13 0 0 0-1.2-.05c-3.9 0-7 1.8-7.5 5.3 0 .4.2.7.6.7h6.6z"/><path d="M11.2 14.55a13 13 0 0 0-1.2-.05c-3.9 0-7 1.8-7.5 5.3 0 .4.2.7.6.7h6.6"/><path fill="currentColor" fillOpacity=".18" d="M18.1 12.9a1.75 1.75 0 0 1 2.5 2.5l-5.1 5.1-3.2.7.7-3.2z"/></Line>;
}

export function MUserPlus(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="9.5" cy="8" r="4"/><path fill="currentColor" fillOpacity=".18" d="M2.85 20.25c-.4 0-.6-.2-.6-.5.5-3.3 3.5-5 7.25-5s6.75 1.7 7.25 5c0 .3-.2.5-.6.5z"/><path d="M18.75 8v6M15.75 11h6"/></Line>;
}

export function MUsers(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="9" cy="8.5" r="3.75"/><path fill="currentColor" fillOpacity=".18" d="M3.1 19.5c-.4 0-.6-.2-.6-.5.5-3 3.2-4.7 6.5-4.7s6 1.7 6.5 4.7c0 .3-.2.5-.6.5z"/><path d="M15.5 5.1a3.6 3.6 0 0 1 0 6.8M18 14.9c1.9.7 3.2 2.2 3.5 4.4"/></Line>;
}

export function MVideo(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="2.5" y="5.5" width="13" height="13" rx="3.5"/><path d="M15.5 10.5l4.3-2.6c.7-.4 1.7.1 1.7 1v6.2c0 .9-1 1.4-1.7 1l-4.3-2.6"/></Line>;
}

export function MVideoOff(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" stroke="none" d="M8.5 5.5H12A3.5 3.5 0 0 1 15.5 9v3.5z"/><path fill="currentColor" fillOpacity=".18" stroke="none" d="M3.53 6.53A3.5 3.5 0 0 0 2.5 9v6A3.5 3.5 0 0 0 6 18.5h6a3.5 3.5 0 0 0 2.47-1.03z"/><path d="M3.5 3.5l17 17M8.5 5.5H12A3.5 3.5 0 0 1 15.5 9v3.5M3.53 6.53A3.5 3.5 0 0 0 2.5 9v6A3.5 3.5 0 0 0 6 18.5h6a3.5 3.5 0 0 0 2.47-1.03M15.5 10.5l4.3-2.6c.7-.4 1.7.1 1.7 1v6.2c0 .9-1 1.4-1.7 1l-1.9-1.15"/></Line>;
}

export function MVolume(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M3 10.5a2 2 0 0 1 2-2h2.2L11 5.2c.8-.7 2-.1 2 .9v11.8c0 1-1.2 1.6-2 .9l-3.8-3.3H5a2 2 0 0 1-2-2z"/><path d="M16.5 9a4.2 4.2 0 0 1 0 6M19 6.2a8.2 8.2 0 0 1 0 11.6"/></Line>;
}

export function MWallpaper(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3" y="3.5" width="18" height="13.5" rx="3.5"/><circle cx="8" cy="8" r="1.4"/><path d="M6.5 17l5.9-5.6a2.4 2.4 0 0 1 3.3 0l4.3 4.1M12 17v3.5M8 20.5h8"/></Line>;
}

export function MWarning(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M10.1 4.6a2.2 2.2 0 0 1 3.8 0l7 12.2a2.2 2.2 0 0 1-1.9 3.3H5a2.2 2.2 0 0 1-1.9-3.3z"/><path d="M12 9v4.25"/><path strokeWidth="2.5" d="M12 16.5h.01"/></Line>;
}

export function MWifi(props: MIconProps) {
  return <Line {...props}><path d="M2.75 9.5a13.5 13.5 0 0 1 18.5 0M5.75 13a9 9 0 0 1 12.5 0M8.75 16.4a4.6 4.6 0 0 1 6.5 0"/><path strokeWidth="2.5" d="M12 19.5h.01"/></Line>;
}

export function MWifiLow(props: MIconProps) {
  return <Line {...props}><path strokeOpacity=".25" d="M2.75 9.5a13.5 13.5 0 0 1 18.5 0M5.75 13a9 9 0 0 1 12.5 0"/><path d="M8.75 16.4a4.6 4.6 0 0 1 6.5 0"/><path strokeWidth="2.5" d="M12 19.5h.01"/></Line>;
}

export function MWifiOff(props: MIconProps) {
  return <Line {...props}><path d="M3.5 3.5l17 17M9.8 6A13.5 13.5 0 0 1 21.25 9.5M2.75 9.5a13.5 13.5 0 0 1 2-1.55M13.6 10.62A9 9 0 0 1 18.25 13M5.75 13a9 9 0 0 1 2.65-1.77M8.75 16.4A4.6 4.6 0 0 1 12 15.06"/><path strokeWidth="2.5" d="M12 19.5h.01"/></Line>;
}

export function MZoomIn(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="10.75" cy="10.75" r="6.75"/><path d="M20.5 20.5l-4.9-4.9M10.75 8v5.5M8 10.75h5.5"/></Line>;
}

export function MZoomOut(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="10.75" cy="10.75" r="6.75"/><path d="M20.5 20.5l-4.9-4.9M8 10.75h5.5"/></Line>;
}
