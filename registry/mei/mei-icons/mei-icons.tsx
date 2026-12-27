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

export function MAccessibility(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><path strokeWidth="2.5" d="M12 7.25h.01"/><path d="M7.75 10.25c2.8.9 5.7.9 8.5 0M12 11v3M9.75 17.25L12 14l2.25 3.25"/></Line>;
}

export function MAlarmClock(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="13" r="7.5"/><path d="M12 9v4.25l2.5 1.5M3 6.5l3-2.75M21 6.5l-3-2.75M6.6 18.4L5 20.5M17.4 18.4l1.6 2.1"/></Line>;
}

export function MAlertCircle(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><path d="M12 7.5v5.25"/><path strokeWidth="2.5" d="M12 16h.01"/></Line>;
}

export function MAlignCenter(props: MIconProps) {
  return <Line {...props}><path d="M4 6h16M7.25 12h9.5M5.5 18h13"/></Line>;
}

export function MAlignJustify(props: MIconProps) {
  return <Line {...props}><path d="M4 6h16M4 12h16M4 18h16"/></Line>;
}

export function MAlignLeft(props: MIconProps) {
  return <Line {...props}><path d="M4 6h16M4 12h9.5M4 18h13"/></Line>;
}

export function MAlignRight(props: MIconProps) {
  return <Line {...props}><path d="M4 6h16M10.5 12H20M7 18h13"/></Line>;
}

export function MArchive(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3" y="4" width="18" height="5" rx="2"/><path fill="currentColor" fillOpacity=".18" d="M4.5 9v8A3.5 3.5 0 0 0 8 20.5h8a3.5 3.5 0 0 0 3.5-3.5V9"/><path d="M10 13h4"/></Line>;
}

export function MArrowDown(props: MIconProps) {
  return <Line {...props}><path d="M12 4.5v15M5.5 13l6.5 6.5 6.5-6.5"/></Line>;
}

export function MArrowDownLeft(props: MIconProps) {
  return <Line {...props}><path d="M18.71 5.29l-13.42 13.42M5.29 7.73v10.98h10.98"/></Line>;
}

export function MArrowDownRight(props: MIconProps) {
  return <Line {...props}><path d="M5.29 5.29l13.42 13.42M18.71 7.73v10.98h-10.98"/></Line>;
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

export function MArrowUpDown(props: MIconProps) {
  return <Line {...props}><path d="M8.25 20V4.5M4.5 8.25L8.25 4.5 12 8.25M15.75 4v15.5M12 15.75l3.75 3.75 3.75-3.75"/></Line>;
}

export function MArrowUpLeft(props: MIconProps) {
  return <Line {...props}><path d="M18.71 18.71l-13.42-13.42M16.27 5.29h-10.98v10.98"/></Line>;
}

export function MArrowUpRight(props: MIconProps) {
  return <Line {...props}><path d="M5.29 18.71l13.42-13.42M7.73 5.29h10.98v10.98"/></Line>;
}

export function MAtSign(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="3.75"/><path d="M15.75 8.25v5a2.625 2.625 0 0 0 5.25 0V12a9 9 0 1 0-3.6 7.2"/></Line>;
}

export function MBag(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5.6 8h12.8a1.5 1.5 0 0 1 1.5 1.4l.8 8.4a2.5 2.5 0 0 1-2.5 2.7H5.8a2.5 2.5 0 0 1-2.5-2.7l.8-8.4A1.5 1.5 0 0 1 5.6 8z"/><path d="M8.5 11.25V7a3.5 3.5 0 0 1 7 0v4.25"/></Line>;
}

export function MBan(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><path d="M5.65 5.65l12.7 12.7"/></Line>;
}

export function MBank(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M11.2 3.4a1.8 1.8 0 0 1 1.6 0L20 7.1c1 .5.6 1.9-.4 1.9H4.4c-1 0-1.4-1.4-.4-1.9z"/><path d="M6 9v7.5M10 9v7.5M14 9v7.5M18 9v7.5M4.5 16.5h15M3 20.5h18"/></Line>;
}

export function MBanknote(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="2.5" y="6" width="19" height="12" rx="3"/><circle cx="12" cy="12" r="2.5"/><path strokeWidth="2.25" d="M6.25 12h.01M17.75 12h.01"/></Line>;
}

export function MBarcode(props: MIconProps) {
  return <Line {...props}><path d="M3.5 5.5v13M11 5.5v13M17.25 5.5v13M20.5 5.5v13"/><path strokeWidth="2.75" d="M7.25 6v12M14 6v12"/></Line>;
}

export function MBasket(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M4 10h16l-1.5 7.8a3 3 0 0 1-2.95 2.45h-7.1A3 3 0 0 1 5.5 17.8z"/><path d="M2.75 10h18.5M7.5 10L11 4M16.5 10L13 4M10 13.5v3.25M14 13.5v3.25"/></Line>;
}

export function MBattery(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="2.5" y="7" width="16.5" height="10" rx="3"/><path d="M6.5 10.5v3M10 10.5v3M21.75 10.75v2.5"/></Line>;
}

export function MBatteryCharging(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="2.5" y="7" width="16.5" height="10" rx="3"/><path d="M11.75 9.25L9.25 12h3l-2.5 2.75M21.75 10.75v2.5"/></Line>;
}

export function MBatteryLow(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="2.5" y="7" width="16.5" height="10" rx="3"/><path d="M6.5 10.5v3M21.75 10.75v2.5"/></Line>;
}

export function MBeaker(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M9.75 3.5v5.2L4.9 17A2.4 2.4 0 0 0 7 20.5h10a2.4 2.4 0 0 0 2.1-3.5l-4.85-8.3V3.5"/><path d="M8.25 3.5h7.5M6.5 14.5h11"/></Line>;
}

export function MBed(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" stroke="none" d="M3 11.5h15a3 3 0 0 1 3 3V16H3z"/><path d="M3 5v14.5M21 19.5v-5a3 3 0 0 0-3-3H3M3 16h18"/><circle fill="currentColor" fillOpacity=".18" cx="7.25" cy="8" r="1.75"/></Line>;
}

export function MBell(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M6 10a6 6 0 0 1 12 0c0 3.2.9 4.7 1.8 5.7.6.7.1 1.8-.8 1.8H5c-.9 0-1.4-1.1-.8-1.8C5.1 14.7 6 13.2 6 10z"/><path d="M9.8 20.5a2.6 2.6 0 0 0 4.4 0M12 4V2.5"/></Line>;
}

export function MBellDot(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12 4A6 6 0 0 0 6 10c0 3.2-.9 4.7-1.8 5.7-.6.7-.1 1.8.8 1.8h14c.9 0 1.4-1.1.8-1.8-.8-.9-1.6-2.2-1.76-4.7"/><path d="M9.8 20.5a2.6 2.6 0 0 0 4.4 0M12 4V2.5"/><circle fill="currentColor" stroke="none" cx="18.25" cy="5.25" r="3"/></Line>;
}

export function MBellOff(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" stroke="none" d="M6.4 7.9A6 6 0 0 0 6 10c0 3.2-.9 4.7-1.8 5.7-.6.7-.1 1.8.8 1.8h11z"/><path fill="currentColor" fillOpacity=".18" stroke="none" d="M9.2 4.7A6 6 0 0 1 18 10c0 1.8.3 3.1.7 4z"/><path d="M3.5 3.5l17 17M9.2 4.7A6 6 0 0 1 18 10c0 1.8.3 3.1.7 4M6.4 7.9A6 6 0 0 0 6 10c0 3.2-.9 4.7-1.8 5.7-.6.7-.1 1.8.8 1.8h10.25M9.8 20.5a2.6 2.6 0 0 0 4.4 0M12 4V2.5"/></Line>;
}

export function MBellPlus(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12 4A6 6 0 0 0 6 10c0 3.2-.9 4.7-1.8 5.7-.6.7-.1 1.8.8 1.8h14c.9 0 1.4-1.1.8-1.8-.8-.9-1.6-2.2-1.76-4.7"/><path d="M9.8 20.5a2.6 2.6 0 0 0 4.4 0M12 4V2.5"/><path d="M18.25 2.75v5.5M15.5 5.5H21"/></Line>;
}

export function MBike(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="5.75" cy="15.25" r="3.5"/><circle fill="currentColor" fillOpacity=".18" cx="18.25" cy="15.25" r="3.5"/><path d="M5.75 15.25L9 8.75h6L12 15.25zM9 8.75l3 6.5M18.25 15.25L14.5 5.25H17M7.5 6.25H10M9 8.75L8.75 6.25"/></Line>;
}

export function MBluetooth(props: MIconProps) {
  return <Line {...props}><path d="M6.5 7.5L17 16.5 12 21V3l5 4.5-10.5 9"/></Line>;
}

export function MBold(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M7 4.5h5.75a3.75 3.75 0 0 1 0 7.5H7z"/><path fill="currentColor" fillOpacity=".18" d="M7 12h6.75a3.75 3.75 0 0 1 0 7.5H7z"/></Line>;
}

export function MBolt(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12.6 3.2L4.9 12.6a1 1 0 0 0 .8 1.65H11l-.9 6.2c-.1.6.6.9 1 .4l7.9-9.45a1 1 0 0 0-.8-1.65H12.7l.9-6.2c.1-.6-.6-.9-1-.35z"/></Line>;
}

export function MBook(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M4.5 5.5A2.5 2.5 0 0 1 7 3h10.5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2.5 2.5 0 0 1-2.5-2.5z"/><path d="M4.5 18.5A2.5 2.5 0 0 1 7 16h12.5M9 7.5h6"/></Line>;
}

export function MBookOpen(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12 6.5C10 5 7 4.5 4.2 4.6A1.2 1.2 0 0 0 3 5.8v11.4c0 .7.5 1.2 1.2 1.2 2.8-.1 5.8.4 7.8 1.9 2-1.5 5-2 7.8-1.9.7 0 1.2-.5 1.2-1.2V5.8c0-.7-.5-1.2-1.2-1.2C17 4.5 14 5 12 6.5z"/><path d="M12 6.5v13.8"/></Line>;
}

export function MBookUser(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5.6 5.5A2.5 2.5 0 0 1 8.1 3H17.6a2.5 2.5 0 0 1 2.5 2.5v13A2.5 2.5 0 0 1 17.6 21H8.1A2.5 2.5 0 0 1 5.6 18.5z"/><circle cx="13.1" cy="9.25" r="2.25"/><path d="M9.6 16.5c.3-1.9 1.7-2.9 3.5-2.9s3.2 1 3.5 2.9M3.85 8.5H7.1M3.85 15.5H7.1"/></Line>;
}

export function MBookmark(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M6 6a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v13.6c0 .9-1 1.4-1.7.8L12 17l-4.3 3.4c-.7.6-1.7.1-1.7-.8z"/></Line>;
}

export function MBraces(props: MIconProps) {
  return <Line {...props}><path d="M9 4H8a2.5 2.5 0 0 0-2.5 2.5v3A2.5 2.5 0 0 1 3 12a2.5 2.5 0 0 1 2.5 2.5v3A2.5 2.5 0 0 0 8 20h1M15 4h1a2.5 2.5 0 0 1 2.5 2.5v3A2.5 2.5 0 0 0 21 12a2.5 2.5 0 0 0-2.5 2.5v3A2.5 2.5 0 0 1 16 20h-1"/></Line>;
}

export function MBrain(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12 5.5a2.75 2.75 0 0 0-5.4-.7 3 3 0 0 0-2.3 3.8 3.3 3.3 0 0 0-.7 5A3.2 3.2 0 0 0 6 18.3 3 3 0 0 0 12 18z"/><path fill="currentColor" fillOpacity=".18" d="M12 5.5a2.75 2.75 0 0 1 5.4-.7 3 3 0 0 1 2.3 3.8 3.3 3.3 0 0 1 .7 5 3.2 3.2 0 0 1-2.4 4.7A3 3 0 0 1 12 18z"/><path d="M6.75 10.75a2.6 2.6 0 0 0 2.5-2.25M6.75 15.25c.2-1.4 1.2-2.3 2.6-2.3M17.25 10.75a2.6 2.6 0 0 1-2.5-2.25M17.25 15.25c-.2-1.4-1.2-2.3-2.6-2.3"/></Line>;
}

export function MBriefcase(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3" y="7" width="18" height="13" rx="3.5"/><path d="M8.5 7V6A2.5 2.5 0 0 1 11 3.5h2A2.5 2.5 0 0 1 15.5 6v1M3 12.25c5.5 2.4 12.5 2.4 18 0M12 13v2.25"/></Line>;
}

export function MBrowser(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3" y="4" width="18" height="16" rx="4"/><path d="M3 9.25h18"/><path strokeWidth="2" d="M6.75 6.7h.01M9.5 6.7h.01"/></Line>;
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

export function MBuilding(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="5" y="3" width="14" height="18" rx="3"/><path d="M10 21v-3.25a2 2 0 0 1 4 0V21"/><path strokeWidth="2" d="M9.25 7.25h.01M14.75 7.25h.01M9.25 11.25h.01M14.75 11.25h.01"/></Line>;
}

export function MBus(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="4.5" y="3.5" width="15" height="15" rx="3.5"/><path d="M4.5 12h15M7.5 18.5v2M16.5 18.5v2"/><path strokeWidth="2.5" d="M8 15.25h.01M16 15.25h.01"/></Line>;
}

export function MCalendar(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3.5" y="5" width="17" height="15.5" rx="3.5"/><path d="M3.5 10.5h17M8 2.75V6.5M16 2.75V6.5"/><path strokeWidth="2.25" d="M8 15.25h.01M12 15.25h.01M16 15.25h.01"/></Line>;
}

export function MCalendarCheck(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3.5" y="5" width="17" height="15.5" rx="3.5"/><path d="M3.5 10.5h17M8 2.75V6.5M16 2.75V6.5M8.75 15.4l2.2 2.2 4.3-4.4"/></Line>;
}

export function MCalendarPlus(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3.5" y="5" width="17" height="15.5" rx="3.5"/><path d="M3.5 10.5h17M8 2.75V6.5M16 2.75V6.5M12 13v5M9.5 15.5h5"/></Line>;
}

export function MCall(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5.2 3.9l1.6-.3a2 2 0 0 1 2.2 1.1l1.1 2.4a2 2 0 0 1-.4 2.2L8.6 10.4a11 11 0 0 0 5 5l1.1-1.1a2 2 0 0 1 2.2-.4l2.4 1.1a2 2 0 0 1 1.1 2.2l-.3 1.6a2.4 2.4 0 0 1-2.5 2A15.5 15.5 0 0 1 3.2 6.4a2.4 2.4 0 0 1 2-2.5z"/></Line>;
}

export function MCallEnd(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M21.69 14.4l-.85 1.24a1.84 1.84 0 0 1-2.15 .72l-2.28-.85a1.84 1.84 0 0 1-1.17-1.69L15.25 12.38a10.12 10.12 0 0 0-6.51 0l0 1.43a1.84 1.84 0 0 1-1.17 1.69l-2.28 .85a1.84 1.84 0 0 1-2.15-.72l-.85-1.24a2.21 2.21 0 0 1 .33-2.93A14.26 14.26 0 0 1 21.37 11.47a2.21 2.21 0 0 1 .33 2.93z"/></Line>;
}

export function MCamera(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M3 9.5a3 3 0 0 1 3-3h1.2a2 2 0 0 0 1.7-1l.3-.5a2 2 0 0 1 1.7-1h2.2a2 2 0 0 1 1.7 1l.3.5a2 2 0 0 0 1.7 1H18a3 3 0 0 1 3 3V17a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z"/><circle cx="12" cy="13" r="3.5"/></Line>;
}

export function MCameraOff(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" stroke="none" d="M5.9 6.5A3 3 0 0 0 3 9.5V17a3 3 0 0 0 3 3h13.4z"/><path fill="currentColor" fillOpacity=".18" stroke="none" d="M9.6 5c.4-.3.8-.5 1.3-.5h2.2a2 2 0 0 1 1.7 1l.3.5a2 2 0 0 0 1.7 1H18a3 3 0 0 1 3 3v7.25z"/><path d="M3.5 3.5l17 17M9.6 5c.4-.3.8-.5 1.3-.5h2.2a2 2 0 0 1 1.7 1l.3.5a2 2 0 0 0 1.7 1H18a3 3 0 0 1 3 3v7.25M5.9 6.5A3 3 0 0 0 3 9.5V17a3 3 0 0 0 3 3h11M9.4 10.7a3.5 3.5 0 0 0 4.9 4.9M12.5 9.55a3.5 3.5 0 0 1 2.95 2.95"/></Line>;
}

export function MCar(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M3 13a3 3 0 0 1 2.2-2.9L7 6.1A3 3 0 0 1 9.7 4.5h4.6A3 3 0 0 1 17 6.1l1.8 4a3 3 0 0 1 2.2 2.9V16.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5z"/><path d="M5.2 10.1h13.6M5.75 18v1.75M18.25 18v1.75"/><path strokeWidth="2.5" d="M7.25 14h.01M16.75 14h.01"/></Line>;
}

export function MCart(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5.8 7h13.4a1.6 1.6 0 0 1 1.6 2l-1.4 5.3a2.5 2.5 0 0 1-2.4 1.9H9.7a2.5 2.5 0 0 1-2.4-2z"/><path d="M2.5 3.5h1.2a1.6 1.6 0 0 1 1.6 1.3L5.8 7"/><path strokeWidth="2.75" d="M10 20.25h.01M16.5 20.25h.01"/></Line>;
}

export function MCast(props: MIconProps) {
  return <Line {...props}><path d="M3 8.5v-1A3.5 3.5 0 0 1 6.5 4h11A3.5 3.5 0 0 1 21 7.5v9a3.5 3.5 0 0 1-3.5 3.5H14M3 12.25A7.75 7.75 0 0 1 10.75 20M3 16a4 4 0 0 1 4 4"/><path strokeWidth="2.25" d="M3.25 19.9h.01"/></Line>;
}

export function MChart(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3.5" y="12" width="4.5" height="8.5" rx="1.5"/><rect fill="currentColor" fillOpacity=".18" x="9.75" y="3.5" width="4.5" height="17" rx="1.5"/><rect fill="currentColor" fillOpacity=".18" x="16" y="8" width="4.5" height="12.5" rx="1.5"/></Line>;
}

export function MChartLine(props: MIconProps) {
  return <Line {...props}><path d="M3.5 3.5V17A3.5 3.5 0 0 0 7 20.5h13.5M7.5 14l3.2-3.7a1.2 1.2 0 0 1 1.8 0l1.6 1.7a1.2 1.2 0 0 0 1.8 0L20 7"/></Line>;
}

export function MChartPie(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M10.5 4.1a8.5 8.5 0 1 0 9.4 9.4h-7.4a2 2 0 0 1-2-2z"/><path d="M14.5 3.5a7.5 7.5 0 0 1 6 6H16A1.5 1.5 0 0 1 14.5 8z"/></Line>;
}

export function MCheck(props: MIconProps) {
  return <Line {...props}><path d="M4.3 12.55L9.25 17.5 19.7 7.05"/></Line>;
}

export function MCheckCheck(props: MIconProps) {
  return <Line {...props}><path d="M2.5 12.5L7 17l9-9.5M12.75 17l8.75-9.5"/></Line>;
}

export function MCheckCircle(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><path d="M8 12.3l2.7 2.7L16 9.6"/></Line>;
}

export function MCheckSquare(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="4" y="4" width="16" height="16" rx="4"/><path d="M8 12.3l2.7 2.7L16 9.6"/></Line>;
}

export function MChevronDown(props: MIconProps) {
  return <Line {...props}><path d="M5.5 8.75l6.5 6.5 6.5-6.5"/></Line>;
}

export function MChevronLeft(props: MIconProps) {
  return <Line {...props}><path d="M15.25 5.5L8.75 12l6.5 6.5"/></Line>;
}

export function MChevronLeftRight(props: MIconProps) {
  return <Line {...props}><path d="M8.5 6.5L3 12l5.5 5.5M15.5 6.5L21 12l-5.5 5.5"/></Line>;
}

export function MChevronRight(props: MIconProps) {
  return <Line {...props}><path d="M8.75 5.5l6.5 6.5-6.5 6.5"/></Line>;
}

export function MChevronUp(props: MIconProps) {
  return <Line {...props}><path d="M5.5 15.25L12 8.75l6.5 6.5"/></Line>;
}

export function MChevronUpDown(props: MIconProps) {
  return <Line {...props}><path d="M6.5 8.5L12 3l5.5 5.5M6.5 15.5L12 21l5.5-5.5"/></Line>;
}

export function MChevronsLeft(props: MIconProps) {
  return <Line {...props}><path d="M11.5 6.5L6 12l5.5 5.5M18 6.5L12.5 12l5.5 5.5"/></Line>;
}

export function MChevronsRight(props: MIconProps) {
  return <Line {...props}><path d="M12.5 6.5L18 12l-5.5 5.5M6 6.5l5.5 5.5L6 17.5"/></Line>;
}

export function MClipboard(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" stroke="none" d="M8.5 4.75H8a3.5 3.5 0 0 0-3.5 3.5v9A3.5 3.5 0 0 0 8 20.75h8a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16 4.75h-.5a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2z"/><path d="M8.5 4.75H8a3.5 3.5 0 0 0-3.5 3.5v9A3.5 3.5 0 0 0 8 20.75h8a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16 4.75h-.5"/><rect x="8.5" y="2.75" width="7" height="4" rx="1.75"/></Line>;
}

export function MClipboardCheck(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" stroke="none" d="M8.5 4.75H8a3.5 3.5 0 0 0-3.5 3.5v9A3.5 3.5 0 0 0 8 20.75h8a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16 4.75h-.5a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2z"/><path d="M8.5 4.75H8a3.5 3.5 0 0 0-3.5 3.5v9A3.5 3.5 0 0 0 8 20.75h8a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16 4.75h-.5"/><rect x="8.5" y="2.75" width="7" height="4" rx="1.75"/><path d="M8.75 13.4l2.2 2.2 4.3-4.4"/></Line>;
}

export function MClipboardList(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" stroke="none" d="M8.5 4.75H8a3.5 3.5 0 0 0-3.5 3.5v9A3.5 3.5 0 0 0 8 20.75h8a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16 4.75h-.5a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2z"/><path d="M8.5 4.75H8a3.5 3.5 0 0 0-3.5 3.5v9A3.5 3.5 0 0 0 8 20.75h8a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16 4.75h-.5"/><rect x="8.5" y="2.75" width="7" height="4" rx="1.75"/><path d="M8.5 11.5h7M8.5 15.5h4.5"/></Line>;
}

export function MClock(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.3 2"/></Line>;
}

export function MClose(props: MIconProps) {
  return <Line {...props}><path d="M5.68 5.68l12.65 12.65M18.32 5.68l-12.65 12.65"/></Line>;
}

export function MCloseCircle(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/></Line>;
}

export function MCloud(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M7 18.5a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.5 1.2A3.9 3.9 0 0 1 17.5 18.5z"/></Line>;
}

export function MCloudDownload(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M8 16.5H7a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.5 1.2A3.9 3.9 0 0 1 17.5 16.5H16"/><path d="M12 12V20.5M9 17.5l3 3 3-3"/></Line>;
}

export function MCloudLightning(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M7.75 16.5H7a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.5 1.2A3.9 3.9 0 0 1 17.5 16.5h-1"/><path d="M12.75 12.5l-2.5 4h3.5l-2.5 4.25"/></Line>;
}

export function MCloudOff(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" stroke="none" d="M7.6 8.1a6 6 0 0 0-1.2 1.94A4.5 4.5 0 0 0 7 19h11.5z"/><path fill="currentColor" fillOpacity=".18" stroke="none" d="M9.7 6.7a6 6 0 0 1 8.2 4.54 3.9 3.9 0 0 1 3 5.52z"/><path d="M3.5 3.5l17 17M7.6 8.1a6 6 0 0 0-1.2 1.94A4.5 4.5 0 0 0 7 19h9.75M9.7 6.7a6 6 0 0 1 8.2 4.54 3.9 3.9 0 0 1 3 5.52"/></Line>;
}

export function MCloudRain(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M7 16.5a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.5 1.2A3.9 3.9 0 0 1 17.5 16.5z"/><path d="M8.25 19.25l-.75 2M12.5 19.25l-.75 2M16.75 19.25l-.75 2"/></Line>;
}

export function MCloudSnow(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M7 16.5a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.5 1.2A3.9 3.9 0 0 1 17.5 16.5z"/><path strokeWidth="2.25" d="M8 19.5h.01M12 21h.01M16 19.5h.01"/></Line>;
}

export function MCloudSun(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M9.9 21a3.75 3.75 0 0 1-.4-7.48 5 5 0 0 1 9.6 1A3.25 3.25 0 0 1 18.7 21z"/><path d="M5.6 12.25A4 4 0 1 1 12.55 9M8.6 3.9V3M2.9 9.6h-.9M4.57 5.57l-.7-.7M12.63 5.57l.7-.7"/></Line>;
}

export function MCloudUpload(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M8 16.5H7a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.5 1.2A3.9 3.9 0 0 1 17.5 16.5H16"/><path d="M12 20.5v-8.5M9 15l3-3 3 3"/></Line>;
}

export function MCode(props: MIconProps) {
  return <Line {...props}><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4.5l-3 15"/></Line>;
}

export function MCoffee(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M4 9h12.5v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16.5 10.5h1.25a2.75 2.75 0 0 1 0 5.5H16.4M8 3.25v2.5M12.5 3.25v2.5"/></Line>;
}

export function MCoins(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="9" cy="9" r="5.75"/><path d="M16.7 9.5a5.75 5.75 0 1 1-7.2 7.2M9 6.75v4.5"/></Line>;
}

export function MColumns(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3" y="4" width="18" height="16" rx="4"/><path d="M12 4v16"/></Line>;
}

export function MCommand(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M9 6.25v11.5A2.75 2.75 0 1 1 6.25 15h11.5A2.75 2.75 0 1 1 15 17.75V6.25A2.75 2.75 0 1 1 17.75 9H6.25A2.75 2.75 0 1 1 9 6.25z"/></Line>;
}

export function MCompass(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><path d="M15.9 8.1l-2.1 5a1.3 1.3 0 0 1-.7.7l-5 2.1 2.1-5a1.3 1.3 0 0 1 .7-.7z"/></Line>;
}

export function MCompose(props: MIconProps) {
  return <Line {...props}><path d="M10.5 5H7A3.5 3.5 0 0 0 3.5 8.5v8.5A3.5 3.5 0 0 0 7 20.5H15.5a3.5 3.5 0 0 0 3.5-3.5V13.5"/><path fill="currentColor" fillOpacity=".18" d="M16.8 4.2a2.12 2.12 0 0 1 3 3l-6.8 6.8-3.75 .75 .75-3.75z"/></Line>;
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

export function MCrop(props: MIconProps) {
  return <Line {...props}><path d="M7 2.75V14a3 3 0 0 0 3 3h11.25M2.75 7H14a3 3 0 0 1 3 3v11.25"/></Line>;
}

export function MCrown(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M3.6 8.8c-.1-.8 .8-1.3 1.4-.8l3 2.6 3.2-5.2a1 1 0 0 1 1.6 0l3.2 5.2 3-2.6c.6-.5 1.5 0 1.4 .8l-1.3 8.5a2 2 0 0 1-2 1.7H6.9a2 2 0 0 1-2-1.7z"/></Line>;
}

export function MCube(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12.9 3.4l6.3 3.5a1.8 1.8 0 0 1 .9 1.6v7a1.8 1.8 0 0 1-.9 1.6l-6.3 3.6a1.8 1.8 0 0 1-1.8 0l-6.3-3.6a1.8 1.8 0 0 1-.9-1.6v-7a1.8 1.8 0 0 1 .9-1.6l6.3-3.5a1.8 1.8 0 0 1 1.8 0z"/><path d="M4.3 7.6l7.7 4.4 7.7-4.4M12 12v8.9"/></Line>;
}

export function MDashboard(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3.5" y="3.5" width="7" height="9" rx="2.25"/><rect x="13.5" y="3.5" width="7" height="5.5" rx="2.25"/><rect x="3.5" y="15" width="7" height="5.5" rx="2.25"/><rect fill="currentColor" fillOpacity=".18" x="13.5" y="11.5" width="7" height="9" rx="2.25"/></Line>;
}

export function MDatabase(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M4.5 5.75C4.5 4.23 7.86 3 12 3s7.5 1.23 7.5 2.75v12.5C19.5 19.8 16.1 21 12 21s-7.5-1.2-7.5-2.75z"/><path d="M4.5 5.75c0 1.52 3.36 2.75 7.5 2.75s7.5-1.23 7.5-2.75"/><path d="M4.5 12c0 1.5 3.4 2.75 7.5 2.75s7.5-1.25 7.5-2.75"/></Line>;
}

export function MDesktop(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="2.75" y="4" width="18.5" height="12.5" rx="3"/><path d="M12 16.5v4M8 20.5h8"/></Line>;
}

export function MDollar(props: MIconProps) {
  return <Line {...props}><path d="M12 3v18M16.5 7.75c-.5-1.75-2.2-2.5-4.5-2.5-2.6 0-4.5 1.2-4.5 3.25 0 4.75 9.25 2.25 9.25 7 0 2.1-2 3.25-4.75 3.25-2.5 0-4.4-1-4.9-3"/></Line>;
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

export function MDumbbell(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="5.5" y="6" width="3.5" height="12" rx="1.5"/><rect fill="currentColor" fillOpacity=".18" x="15" y="6" width="3.5" height="12" rx="1.5"/><path d="M9 12h6M2.75 9.5v5M21.25 9.5v5"/></Line>;
}

export function MEnter(props: MIconProps) {
  return <Line {...props}><path d="M19.5 5.5v5.5a3 3 0 0 1-3 3h-12M9 9.5l-4.5 4.5L9 18.5"/></Line>;
}

export function MEraser(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M11.6 5a2.4 2.4 0 0 1 3.4 0l4.6 4.6a2.4 2.4 0 0 1 0 3.4L13 19.6H8.4l-4-4a2.4 2.4 0 0 1 0-3.4z"/><path d="M8 8.6l8 8M8.4 19.6h12.1"/></Line>;
}

export function MExternalLink(props: MIconProps) {
  return <Line {...props}><path d="M11 4.5H7.5a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3h9a3 3 0 0 0 3-3V13"/><path d="M11.5 12.5l8-8M14.5 4.5h5v5"/></Line>;
}

export function MEye(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M2.5 12C4.3 8 7.8 5.5 12 5.5s7.7 2.5 9.5 6.5c-1.8 4-5.3 6.5-9.5 6.5S4.3 16 2.5 12z"/><circle cx="12" cy="12" r="3"/></Line>;
}

export function MEyeOff(props: MIconProps) {
  return <Line {...props}><path d="M3 9.75C4.9 13.2 8.2 15 12 15s7.1-1.8 9-5.25M12 15v3.25M6.5 13.4l-1.9 2.6M17.5 13.4l1.9 2.6"/></Line>;
}

export function MEyedropper(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M13.5 8L6 15.5a3 3 0 0 0-.85 1.6L4.5 19.5l2.4-.65a3 3 0 0 0 1.6-.85L16 10.5"/><path d="M13.25 7.75L16.5 4.5a2.12 2.12 0 0 1 3 3l-3.25 3.25M11.5 6l6.5 6.5"/></Line>;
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

export function MFileCheck(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5 6a3 3 0 0 1 3-3h5.5L19 8.5V18a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z"/><path d="M13.5 3v3.5a2 2 0 0 0 2 2H19M9 14.5l2.1 2.1 3.9-4"/></Line>;
}

export function MFileCode(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5 6a3 3 0 0 1 3-3h5.5L19 8.5V18a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z"/><path d="M13.5 3v3.5a2 2 0 0 0 2 2H19M10 12l-2.25 2.25L10 16.5M14 12l2.25 2.25L14 16.5"/></Line>;
}

export function MFilePlus(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5 6a3 3 0 0 1 3-3h5.5L19 8.5V18a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z"/><path d="M13.5 3v3.5a2 2 0 0 0 2 2H19M12 11.5V17M9.25 14.25h5.5"/></Line>;
}

export function MFileX(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5 6a3 3 0 0 1 3-3h5.5L19 8.5V18a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z"/><path d="M13.5 3v3.5a2 2 0 0 0 2 2H19M10 12.5l4 4M14 12.5l-4 4"/></Line>;
}

export function MFiles(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M8 5.5A2.5 2.5 0 0 1 10.5 3h4l5 5v7a2.5 2.5 0 0 1-2.5 2.5h-6.5A2.5 2.5 0 0 1 8 15z"/><path d="M14.5 3v3a2 2 0 0 0 2 2h3M4.5 8v9.5A3.5 3.5 0 0 0 8 21h7.5"/></Line>;
}

export function MFilm(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3" y="4" width="18" height="16" rx="4"/><path d="M7.5 4v16M16.5 4v16M3 9.25h4.5M3 14.75h4.5M16.5 9.25H21M16.5 14.75H21M7.5 12h9"/></Line>;
}

export function MFilter(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M4.7 3.75h14.6A1.5 1.5 0 0 1 20.4 6.25l-5.9 6.4v4a2 2 0 0 1-.9 1.7L11 20.05a1 1 0 0 1-1.5-.9v-6.5L3.6 6.25a1.5 1.5 0 0 1 1.1-2.5z"/></Line>;
}

export function MFingerprint(props: MIconProps) {
  return <Line {...props}><path d="M5.75 18c.8-1.7 1.25-3.6 1.25-6a5 5 0 0 1 10 0c0 1.3-.1 2.5-.25 3.75M12 12c0 3.3-.7 6.2-2.1 8.75M16 18.75c-.2.8-.45 1.4-.75 2.1M4 13.75c.1-.6.1-1.1.1-1.75a7.9 7.9 0 0 1 13.4-5.7M19.5 9.5c.3.8.4 1.6.4 2.5 0 1.1 0 2.1-.15 3.1"/></Line>;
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

export function MFolderOpen(props: MIconProps) {
  return <Line {...props}><path d="M3 17.3V7.5a3 3 0 0 1 3-3h3a3 3 0 0 1 2.3 1.1L12.5 7H16a3 3 0 0 1 3 3v.5"/><path fill="currentColor" fillOpacity=".18" d="M7.4 10.5h12.3a1.8 1.8 0 0 1 1.7 2.3L20 17.6a2.6 2.6 0 0 1-2.5 1.9H5.2A2.2 2.2 0 0 1 3 17.3c0-.2 0-.4.1-.6l1.8-4.4a2.6 2.6 0 0 1 2.5-1.8z"/></Line>;
}

export function MFolderPlus(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M3 7.5a3 3 0 0 1 3-3h3a3 3 0 0 1 2.3 1.1L12.5 7H18a3 3 0 0 1 3 3v6.5a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z"/><path d="M12 10.75v5M9.5 13.25h5"/></Line>;
}

export function MForward(props: MIconProps) {
  return <Line {...props}><path d="M14.5 5l6 6-6 6M20.5 11H11a7.5 7.5 0 0 0-7.5 7.5"/></Line>;
}

export function MFrown(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><path strokeWidth="2.25" d="M9 9.75h.01M15 9.75h.01"/><path d="M8.25 16.25c1-1.5 2.3-2.2 3.75-2.2s2.75.7 3.75 2.2"/></Line>;
}

export function MFuel(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="4" y="3.5" width="10" height="17" rx="2.5"/><rect x="7" y="6.75" width="4" height="3.5" rx="1"/><path d="M14 12h1.25a2 2 0 0 1 2 2v2.5a1.75 1.75 0 0 0 3.5 0V9L18 6.25M2.75 20.5h12.5"/></Line>;
}

export function MGalleryVertical(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3.5" y="6.5" width="17" height="11" rx="3"/><path d="M5.5 3h13M5.5 21h13"/></Line>;
}

export function MGamepad(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M7.5 6h9a5 5 0 0 1 4.9 4.2l.8 4.6a2.6 2.6 0 0 1-4.6 2l-1.85-2.3h-7.5L6.4 16.8a2.6 2.6 0 0 1-4.6-2l.8-4.6A5 5 0 0 1 7.5 6z"/><path d="M8 8.5v3M6.5 10h3"/><path strokeWidth="2.25" d="M15 11.25h.01M17.25 9h.01"/></Line>;
}

export function MGauge(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5.3 19.75a9.25 9.25 0 1 1 13.4 0z"/><path d="M12 14.5L15.75 10"/><path strokeWidth="3.25" d="M12 14.5h.01"/></Line>;
}

export function MGift(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5 12.5v5a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-5"/><rect x="3.5" y="8" width="17" height="4.5" rx="1.5"/><path d="M12 8v12.5M12 8C10.5 4 6.5 2.8 6.5 5.6 6.5 7.3 8.5 8 12 8zM12 8c1.5-4 5.5-5.2 5.5-2.4C17.5 7.3 15.5 8 12 8z"/></Line>;
}

export function MGitBranch(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="6.5" cy="5.5" r="2.5"/><circle fill="currentColor" fillOpacity=".18" cx="6.5" cy="18.5" r="2.5"/><circle fill="currentColor" fillOpacity=".18" cx="17.5" cy="7.5" r="2.5"/><path d="M6.5 8v8M17.5 10v.25a4 4 0 0 1-4 4H9.25a2.75 2.75 0 0 0-2.75 1.75"/></Line>;
}

export function MGitCommit(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="3.75"/><path d="M2.75 12h5.5M15.75 12h5.5"/></Line>;
}

export function MGitMerge(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="6.5" cy="5.5" r="2.5"/><circle fill="currentColor" fillOpacity=".18" cx="6.5" cy="18.5" r="2.5"/><circle fill="currentColor" fillOpacity=".18" cx="17.5" cy="14" r="2.5"/><path d="M6.5 8v8M6.5 8c.4 3.6 3.4 6 8.5 6"/></Line>;
}

export function MGitPullRequest(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="6" cy="5.5" r="2.5"/><circle fill="currentColor" fillOpacity=".18" cx="6" cy="18.5" r="2.5"/><circle fill="currentColor" fillOpacity=".18" cx="18" cy="18.5" r="2.5"/><path d="M6 8v8M18 16V9.5a4 4 0 0 0-4-4h-2.75M14 2.75L11.25 5.5 14 8.25"/></Line>;
}

export function MGlasses(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="6.75" cy="14.5" r="3.75"/><circle fill="currentColor" fillOpacity=".18" cx="17.25" cy="14.5" r="3.75"/><path d="M10.4 13.75a1.85 1.85 0 0 1 3.2 0M3 14.5l1.6-6.8A2.25 2.25 0 0 1 6.8 6h.7M21 14.5l-1.6-6.8A2.25 2.25 0 0 0 17.2 6h-.7"/></Line>;
}

export function MGlobe(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3z"/></Line>;
}

export function MGraduationCap(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12 4.5l9.5 4.75L12 14 2.5 9.25z"/><path d="M6.5 11.5V16c0 1.5 2.5 3 5.5 3s5.5-1.5 5.5-3v-4.5M21.5 9.25V15"/></Line>;
}

export function MGrid(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3.5" y="3.5" width="7" height="7" rx="2.25"/><rect x="13.5" y="3.5" width="7" height="7" rx="2.25"/><rect x="3.5" y="13.5" width="7" height="7" rx="2.25"/><rect fill="currentColor" fillOpacity=".18" x="13.5" y="13.5" width="7" height="7" rx="2.25"/></Line>;
}

export function MGrip(props: MIconProps) {
  return <Line {...props}><path strokeWidth="2.75" d="M9 5.5h.01M15 5.5h.01M9 12h.01M15 12h.01M9 18.5h.01M15 18.5h.01"/></Line>;
}

export function MHand(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M7.6 13.5V6.25a1.5 1.5 0 0 1 3 0V4.5a1.5 1.5 0 0 1 3 0v1.25a1.5 1.5 0 0 1 3 0v3.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7c-2.6 0-4.2-1-5.6-3.2l-2.5-4a1.5 1.5 0 0 1 2.4-1.7z"/><path d="M10.6 6.25V11M13.6 5.75v5M16.6 9.25V11.5"/></Line>;
}

export function MHardDrive(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M3.4 13.6L5.7 7a3 3 0 0 1 2.8-2h7a3 3 0 0 1 2.8 2l2.3 6.6"/><rect fill="currentColor" fillOpacity=".18" x="3" y="12.5" width="18" height="7" rx="2.5"/><path strokeWidth="2.5" d="M13.5 16h.01M17 16h.01"/></Line>;
}

export function MHash(props: MIconProps) {
  return <Line {...props}><path d="M9.75 4l-2 16M16.25 4l-2 16M4.5 9h16M3.5 15h16"/></Line>;
}

export function MHatGlasses(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M6 11.25l1.2-5.4a2.4 2.4 0 0 1 3.2-1.7l.9.35a2 2 0 0 0 1.4 0l.9-.35a2.4 2.4 0 0 1 3.2 1.7l1.2 5.4z"/><path d="M2.75 11.25h18.5M10 16.6a2.6 2.6 0 0 1 4 0"/><circle fill="currentColor" fillOpacity=".18" cx="7" cy="17.25" r="3"/><circle fill="currentColor" fillOpacity=".18" cx="17" cy="17.25" r="3"/></Line>;
}

export function MHeading(props: MIconProps) {
  return <Line {...props}><path d="M6 4.5v15M18 4.5v15M6 12h12"/></Line>;
}

export function MHeadphones(props: MIconProps) {
  return <Line {...props}><path d="M3.5 16v-4a8.5 8.5 0 0 1 17 0v4"/><rect fill="currentColor" fillOpacity=".18" x="3.5" y="14" width="4.5" height="6.5" rx="2"/><rect fill="currentColor" fillOpacity=".18" x="16" y="14" width="4.5" height="6.5" rx="2"/></Line>;
}

export function MHeadphonesOff(props: MIconProps) {
  return <Line {...props}><path d="M3.5 3.5l17 17M7.6 4.73A8.5 8.5 0 0 1 20.5 12v4M4.73 7.6A8.5 8.5 0 0 0 3.5 12v4"/><path fill="currentColor" fillOpacity=".18" d="M20.5 17.1V16a2 2 0 0 0-2-2h-1.1"/><rect fill="currentColor" fillOpacity=".18" x="3.5" y="14" width="4.5" height="6.5" rx="2"/></Line>;
}

export function MHeart(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12 20.3C6 16.4 3 13 3 9.2a5 5 0 0 1 9-2.9 5 5 0 0 1 9 2.9c0 3.8-3 7.2-9 11.1z"/></Line>;
}

export function MHelpCircle(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><path d="M9.4 9.5a2.6 2.6 0 1 1 3.9 2.25c-.8.45-1.3.95-1.3 1.75"/><path strokeWidth="2.5" d="M12 16.75h.01"/></Line>;
}

export function MHighlighter(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M14.5 4a1.5 1.5 0 0 1 2.1 0l2.9 2.9a1.5 1.5 0 0 1 0 2.1L13 15.5h-2.5L8 13v-2.5z"/><path d="M8 13l-3.5 3.5h5l1-1M3.5 20.5h17"/></Line>;
}

export function MHistory(props: MIconProps) {
  return <Line {...props}><path d="M4 4V8.5h4.5M4.6 8.35A8.25 8.25 0 1 1 3.75 12M12 7.75v4.5l3 1.75"/></Line>;
}

export function MHome(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M4 10.6l6.7-6a2 2 0 0 1 2.6 0l6.7 6V18a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18z"/><path d="M9.5 20.5V16a2.5 2.5 0 0 1 5 0v4.5"/></Line>;
}

export function MHourglass(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M7 3.25V6.6a3 3 0 0 0 1 2.2L11.2 12 8 15.2a3 3 0 0 0-1 2.2v3.35h10V17.4a3 3 0 0 0-1-2.2L12.8 12 16 8.8a3 3 0 0 0 1-2.2V3.25z"/><path d="M5.25 3.25h13.5M5.25 20.75h13.5"/></Line>;
}

export function MIDCard(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="2.5" y="5" width="19" height="14" rx="3.5"/><circle cx="8" cy="10" r="2"/><path d="M5 15.5c.4-1.3 1.5-2 3-2s2.6.7 3 2M14.5 10h4M14.5 14h4"/></Line>;
}

export function MImage(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3" y="4" width="18" height="16" rx="4"/><circle cx="8.5" cy="9" r="1.5"/><path d="M3.5 17l4.3-4a2.5 2.5 0 0 1 3.4 0l6 5.8M14.2 15.7l1.7-1.6a2.5 2.5 0 0 1 3.4 0l1.4 1.3"/></Line>;
}

export function MImages(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="6.5" y="3.5" width="14.5" height="14" rx="3.5"/><circle cx="11" cy="8" r="1.25"/><path d="M7 15.2l2.9-2.7a2 2 0 0 1 2.7 0l5.1 4.9M3 8v9.5A3.5 3.5 0 0 0 6.5 21H16"/></Line>;
}

export function MInbox(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M3.5 13.5l2.4-7a3 3 0 0 1 2.8-2h6.6a3 3 0 0 1 2.8 2l2.4 7v3A3.5 3.5 0 0 1 17 20H7a3.5 3.5 0 0 1-3.5-3.5z"/><path d="M3.5 13.5h4.25a1 1 0 0 1 .95.7 3.45 3.45 0 0 0 6.6 0 1 1 0 0 1 .95-.7h4.25"/></Line>;
}

export function MIndent(props: MIconProps) {
  return <Line {...props}><path d="M4 5h16M11.5 9.7H20M11.5 14.3H20M4 19h16M4 9.25L7 12l-3 2.75"/></Line>;
}

export function MInfo(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><path d="M12 11.25V16"/><path strokeWidth="2.5" d="M12 8h.01"/></Line>;
}

export function MItalic(props: MIconProps) {
  return <Line {...props}><path d="M10 4.5h7.5M6.5 19.5H14M14 4.5l-4 15"/></Line>;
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

export function MLifebuoy(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M5.65 5.65l3.5 3.5M14.85 14.85l3.5 3.5M5.65 18.35l3.5-3.5M14.85 9.15l3.5-3.5"/></Line>;
}

export function MLightbulb(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M9 17.25c0-1.9-.9-2.8-1.8-3.9a6.25 6.25 0 1 1 9.6 0c-.9 1.1-1.8 2-1.8 3.9z"/><path d="M9.75 20.5h4.5"/></Line>;
}

export function MLink(props: MIconProps) {
  return <Line {...props}><path d="M10 14a4 4 0 0 0 5.7 0l3.6-3.6a4 4 0 0 0-5.7-5.7l-1.2 1.2M14 10a4 4 0 0 0-5.7 0l-3.6 3.6a4 4 0 0 0 5.7 5.7l1.2-1.2"/></Line>;
}

export function MList(props: MIconProps) {
  return <Line {...props}><path d="M9 6h11.5M9 12h11.5M9 18h7.5"/><path strokeWidth="2.75" d="M4.25 6h.01M4.25 12h.01M4.25 18h.01"/></Line>;
}

export function MListChecks(props: MIconProps) {
  return <Line {...props}><path d="M3.25 6.75l1.6 1.6 3-3.4M3.25 16.75l1.6 1.6 3-3.4M12 6.75h8.5M12 16.75h8.5"/></Line>;
}

export function MListOrdered(props: MIconProps) {
  return <Line {...props}><path d="M10.5 6h10M10.5 12h10M10.5 18h10M4 5l1.6-.9v5M3.75 15.7c.3-.7.9-1.1 1.6-1.1.9 0 1.5.6 1.5 1.3 0 1.2-1.4 1.8-3 3.7h3.2"/></Line>;
}

export function MLoader(props: MIconProps) {
  return <Line {...props}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.65 5.65l2.8 2.8M15.55 15.55l2.8 2.8M5.65 18.35l2.8-2.8M15.55 8.45l2.8-2.8"/></Line>;
}

export function MLock(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="4.5" y="10.5" width="15" height="10.5" rx="3.25"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5M12 14.75v2"/></Line>;
}

export function MLogIn(props: MIconProps) {
  return <Line {...props}><path d="M10.5 4.5h6.5a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H10.5"/><path d="M4 12H14.5M11 8.5L14.5 12l-3.5 3.5"/></Line>;
}

export function MLogOut(props: MIconProps) {
  return <Line {...props}><path d="M13.5 4.5H7a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3H13.5"/><path d="M10 12h10M16.5 8.5l3.5 3.5-3.5 3.5"/></Line>;
}

export function MLuggage(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="5" y="7" width="14" height="12.5" rx="3"/><path d="M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7M9.5 11v4.5M14.5 11v4.5M8 19.5V21M16 19.5V21"/></Line>;
}

export function MMail(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3" y="5" width="18" height="14" rx="3.5"/><path d="M3.75 7.5l6.5 4.9a2.8 2.8 0 0 0 3.5 0l6.5-4.9"/></Line>;
}

export function MMailOpen(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M3 10.2a3 3 0 0 1 1.4-2.5l6-3.8a3 3 0 0 1 3.2 0l6 3.8a3 3 0 0 1 1.4 2.5v7.3a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z"/><path d="M3.75 10.5l6.5 4.2a3.2 3.2 0 0 0 3.5 0l6.5-4.2"/></Line>;
}

export function MMap(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M9 4.5L4.2 6.4A2 2 0 0 0 3 8.3v9.6a1 1 0 0 0 1.4.9L9 17l6 2.5 4.8-1.9a2 2 0 0 0 1.2-1.9V6.1a1 1 0 0 0-1.4-.9L15 7z"/><path d="M9 4.5V17M15 7v12.5"/></Line>;
}

export function MMapPin(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12 21.25c-4.7-4.3-7-7.8-7-11.1a7 7 0 0 1 14 0c0 3.3-2.3 6.8-7 11.1z"/><circle cx="12" cy="10" r="2.5"/></Line>;
}

export function MMaximize(props: MIconProps) {
  return <Line {...props}><path d="M8.5 3.75H6.75a3 3 0 0 0-3 3V8.5M15.5 3.75h1.75a3 3 0 0 1 3 3V8.5M20.25 15.5v1.75a3 3 0 0 1-3 3H15.5M8.5 20.25H6.75a3 3 0 0 1-3-3V15.5"/></Line>;
}

export function MMedal(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="9" r="5.75"/><path d="M8.4 13.5L7 21l5-2.75L17 21l-1.4-7.5M9.75 9.1l1.6 1.6 2.9-3"/></Line>;
}

export function MMegaphone(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M4.5 9.5h3.7L17 5a1.4 1.4 0 0 1 2 1.25v11.5A1.4 1.4 0 0 1 17 19l-8.8-4.5H4.5A1.5 1.5 0 0 1 3 13v-2a1.5 1.5 0 0 1 1.5-1.5z"/><path d="M7.5 14.5l1.1 5.25h2.65l-.8-4M21.75 10.5v3"/></Line>;
}

export function MMeh(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><path strokeWidth="2.25" d="M9 9.75h.01M15 9.75h.01"/><path d="M8.75 15h6.5"/></Line>;
}

export function MMenu(props: MIconProps) {
  return <Line {...props}><path d="M4 7h16M4 12h16M4 17h10"/></Line>;
}

export function MMessage(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12 4c5 0 9 3.3 9 7.6s-4 7.6-9 7.6a10.6 10.6 0 0 1-3-.4l-4.1 1.8c-.6.3-1.3-.3-1.1-1l.9-3A7 7 0 0 1 3 11.6C3 7.3 7 4 12 4z"/><path strokeWidth="2.25" d="M8.25 11.75h.01M12 11.75h.01M15.75 11.75h.01"/></Line>;
}

export function MMessagePlus(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M6.5 4h11A3.5 3.5 0 0 1 21 7.5v6a3.5 3.5 0 0 1-3.5 3.5H11l-4.3 3.5c-.7.5-1.7.1-1.7-.8v-3A3.5 3.5 0 0 1 3 13.5v-6A3.5 3.5 0 0 1 6.5 4z"/><path d="M12 7.5v6M9 10.5h6"/></Line>;
}

export function MMessageSquare(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M6.5 4h11A3.5 3.5 0 0 1 21 7.5v6a3.5 3.5 0 0 1-3.5 3.5H11l-4.3 3.5c-.7.5-1.7.1-1.7-.8v-3A3.5 3.5 0 0 1 3 13.5v-6A3.5 3.5 0 0 1 6.5 4z"/><path d="M8 8.75h8M8 12.25h5"/></Line>;
}

export function MMessages(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M6 3.5h7a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3H8.5L5.6 15c-.6.4-1.3 0-1.3-.7V12A3 3 0 0 1 3 9.5v-3a3 3 0 0 1 3-3z"/><path d="M19 9.2a3 3 0 0 1 2 2.8v3a3 3 0 0 1-1.3 2.5v2.2c0 .7-.8 1.1-1.3.7L15.5 18H12a3 3 0 0 1-2.8-2"/></Line>;
}

export function MMic(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="8.5" y="2.75" width="7" height="12" rx="3.5"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5v2.75"/></Line>;
}

export function MMicOff(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" stroke="none" d="M8.5 8.5v2.75a3.5 3.5 0 0 0 5.6 2.8z"/><path fill="currentColor" fillOpacity=".18" stroke="none" d="M9.1 4.3a3.5 3.5 0 0 1 6.4 1.95v4.45z"/><path d="M3.5 3.5l17 17M8.5 8.5v2.75a3.5 3.5 0 0 0 5.6 2.8M9.1 4.3a3.5 3.5 0 0 1 6.4 1.95v4.45M5 11.5a7 7 0 0 0 11.4 5.4M19 11.5a7 7 0 0 1-.6 2.8M12 18.5v2.75"/></Line>;
}

export function MMinimize(props: MIconProps) {
  return <Line {...props}><path d="M8.75 3.75V6A2.75 2.75 0 0 1 6 8.75H3.75M15.25 3.75V6A2.75 2.75 0 0 0 18 8.75h2.25M20.25 15.25H18A2.75 2.75 0 0 0 15.25 18v2.25M8.75 20.25V18A2.75 2.75 0 0 0 6 15.25H3.75"/></Line>;
}

export function MMinus(props: MIconProps) {
  return <Line {...props}><path d="M5 12h14"/></Line>;
}

export function MMinusCircle(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><path d="M8 12h8"/></Line>;
}

export function MMoon(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M20.5 14.3A8.75 8.75 0 1 1 9.7 3.5a7 7 0 0 0 10.8 10.8z"/></Line>;
}

export function MMoreHorizontal(props: MIconProps) {
  return <Line {...props}><path strokeWidth="2.75" d="M5 12h.01M12 12h.01M19 12h.01"/></Line>;
}

export function MMoreVertical(props: MIconProps) {
  return <Line {...props}><path strokeWidth="2.75" d="M12 5h.01M12 12h.01M12 19h.01"/></Line>;
}

export function MMountain(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M2.9 16.65L8.3 6.75a1.7 1.7 0 0 1 3 0l2.2 4 1-1.6a1.6 1.6 0 0 1 2.7 0l4 7.3a1.6 1.6 0 0 1-1.4 2.3H4.3a1.5 1.5 0 0 1-1.4-2.1z"/></Line>;
}

export function MMouse(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="6" y="2.75" width="12" height="18.5" rx="6"/><path d="M12 7v3.5"/></Line>;
}

export function MMousePointer(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5.6 4.3l13.9 5.1c.9.3.9 1.6 0 1.9L14 13a1.6 1.6 0 0 0-1 1l-1.7 5.5c-.3.9-1.6.9-1.9 0L4.3 5.6c-.3-.8.5-1.6 1.3-1.3z"/></Line>;
}

export function MMousePointerClick(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M10.3 9.3l9.9 3.6c.8.3.8 1.5 0 1.8l-3.7 1.2a1 1 0 0 0-.6.6l-1.2 3.7c-.3.8-1.5.8-1.8 0L9.3 10.3c-.3-.6.4-1.3 1-1z"/><path d="M9 3v2.5M3 9h2.5M4.75 4.75l1.8 1.8M13.25 4.75l-1.8 1.8M4.75 13.25l1.8-1.8"/></Line>;
}

export function MMove(props: MIconProps) {
  return <Line {...props}><path d="M12 3v18M3 12h18M9.25 5.75L12 3l2.75 2.75M9.25 18.25L12 21l2.75-2.75M5.75 9.25L3 12l2.75 2.75M18.25 9.25L21 12l-2.75 2.75"/></Line>;
}

export function MMusic(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="6.5" cy="17.5" r="3"/><circle fill="currentColor" fillOpacity=".18" cx="17" cy="15.5" r="3"/><path d="M9.5 17.5V7.3a2 2 0 0 1 1.6-2l6.5-1.3A2 2 0 0 1 20 6v9.5M9.5 10.5L20 8.4"/></Line>;
}

export function MMusicX(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="7" cy="17" r="3.25"/><path d="M10.25 17V6.8a2 2 0 0 1 1.6-2l6.3-1.25A1.5 1.5 0 0 1 20 5v5M10.25 10L20 8.05M15.5 14l5 5M20.5 14l-5 5"/></Line>;
}

export function MNavigation(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M11 3.9a1.1 1.1 0 0 1 2 0l6.6 14.7a1.1 1.1 0 0 1-1.5 1.4L12 17.25 5.9 20a1.1 1.1 0 0 1-1.5-1.4z"/></Line>;
}

export function MNetwork(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="6" r="2.75"/><circle fill="currentColor" fillOpacity=".18" cx="5.75" cy="17.25" r="2.75"/><circle fill="currentColor" fillOpacity=".18" cx="18.25" cy="17.25" r="2.75"/><path d="M10.65 8.4l-3.55 6.45M13.35 8.4l3.55 6.45M8.5 17.25h7"/></Line>;
}

export function MNewspaper(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M3 7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v11a2 2 0 0 0 2 2H6a3 3 0 0 1-3-3z"/><path d="M17 9.5h1.5A2.5 2.5 0 0 1 21 12v6a2 2 0 0 1-2 2M6.75 8.25h6.5M6.75 12h6.5M6.75 15.75h4"/></Line>;
}

export function MNote(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M4 7.5A3.5 3.5 0 0 1 7.5 4h9A3.5 3.5 0 0 1 20 7.5V14l-6 6H7.5A3.5 3.5 0 0 1 4 16.5z"/><path d="M14 20v-3a3 3 0 0 1 3-3h3"/></Line>;
}

export function MOutdent(props: MIconProps) {
  return <Line {...props}><path d="M4 5h16M11.5 9.7H20M11.5 14.3H20M4 19h16M7 9.25L4 12l3 2.75"/></Line>;
}

export function MPackage(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M4 8.5h16v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/><path d="M4 8.5l1.9-3.6a2.6 2.6 0 0 1 2.3-1.4h7.6a2.6 2.6 0 0 1 2.3 1.4L20 8.5M12 3.5v5M9.5 12.5h5"/></Line>;
}

export function MPalette(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12 3a9 9 0 0 0 0 18c1.6 0 2.3-1.1 2-2.3-.4-1.6.5-2.7 2-2.7h1.7A3.3 3.3 0 0 0 21 12.7C21 7.3 17 3 12 3z"/><path strokeWidth="2.5" d="M7.25 12.5h.01M9 8.25h.01M13.5 7h.01M17 10h.01"/></Line>;
}

export function MPanelBottom(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" stroke="none" d="M3 14.5V16a4 4 0 0 0 4 4h10a4 4 0 0 0 4-4v-1.5z"/><rect x="3" y="4" width="18" height="16" rx="4"/><path d="M3 14.5h18"/></Line>;
}

export function MPanelLeft(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" stroke="none" d="M9.25 4H7a4 4 0 0 0-4 4v8a4 4 0 0 0 4 4h2.25z"/><rect x="3" y="4" width="18" height="16" rx="4"/><path d="M9.25 4v16"/></Line>;
}

export function MPanelRight(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" stroke="none" d="M14.75 4H17a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-2.25z"/><rect x="3" y="4" width="18" height="16" rx="4"/><path d="M14.75 4v16"/></Line>;
}

export function MPaperclip(props: MIconProps) {
  return <Line {...props}><path d="M20 11.5l-7.8 7.8a4.95 4.95 0 0 1-7-7L13.4 4a3.33 3.33 0 0 1 4.7 4.7l-8.2 8.2a1.63 1.63 0 0 1-2.3-2.3l7.5-7.5"/></Line>;
}

export function MPassword(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="2.5" y="7" width="19" height="10" rx="3.5"/><path strokeWidth="2.5" d="M7.5 12h.01M12 12h.01M16.5 12h.01"/></Line>;
}

export function MPause(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="5.5" y="4" width="4.5" height="16" rx="1.75"/><rect fill="currentColor" fillOpacity=".18" x="14" y="4" width="4.5" height="16" rx="1.75"/></Line>;
}

export function MPaw(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12 12c2.6 0 5.5 2.8 5.5 5.4 0 1.9-1.4 3-3 3-1 0-1.6-.4-2.5-.4s-1.5.4-2.5.4c-1.6 0-3-1.1-3-3C6.5 14.8 9.4 12 12 12z"/><circle fill="currentColor" fillOpacity=".18" cx="4.75" cy="11" r="1.75"/><circle fill="currentColor" fillOpacity=".18" cx="9" cy="6" r="2"/><circle fill="currentColor" fillOpacity=".18" cx="15" cy="6" r="2"/><circle fill="currentColor" fillOpacity=".18" cx="19.25" cy="11" r="1.75"/></Line>;
}

export function MPencil(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M15.2 4.8a2.83 2.83 0 0 1 4 4L9 19l-5 1 1-5z"/><path d="M12.75 7.25l4 4"/></Line>;
}

export function MPercent(props: MIconProps) {
  return <Line {...props}><path d="M18.5 5.5l-13 13"/><circle fill="currentColor" fillOpacity=".18" cx="7.25" cy="7.25" r="2.75"/><circle fill="currentColor" fillOpacity=".18" cx="16.75" cy="16.75" r="2.75"/></Line>;
}

export function MPhone(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="6.5" y="2.5" width="11" height="19" rx="3"/><path d="M10.75 18h2.5"/></Line>;
}

export function MPictureInPicture(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" stroke="none" d="M21 10V8a3.5 3.5 0 0 0-3.5-3.5h-11A3.5 3.5 0 0 0 3 8v8a3.5 3.5 0 0 0 3.5 3.5h3V13a3 3 0 0 1 3-3z"/><path d="M21 10V8a3.5 3.5 0 0 0-3.5-3.5h-11A3.5 3.5 0 0 0 3 8v8a3.5 3.5 0 0 0 3.5 3.5h3"/><rect fill="currentColor" fillOpacity=".18" x="12.5" y="13" width="8.75" height="6.75" rx="2"/></Line>;
}

export function MPill(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12.9 4.6a4.6 4.6 0 0 1 6.5 6.5l-8.3 8.3a4.6 4.6 0 0 1-6.5-6.5z"/><path d="M8.75 8.75l6.5 6.5"/></Line>;
}

export function MPin(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M9 3.5h6a1 1 0 0 1 .9 1.45l-.9 1.8V11l2.6 2.6a1 1 0 0 1-.7 1.7H7.1a1 1 0 0 1-.7-1.7L9 11V6.75l-.9-1.8A1 1 0 0 1 9 3.5z"/><path d="M12 15.3V21"/></Line>;
}

export function MPlane(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12 2.5c1 0 1.75 1 1.75 2.5v4.25l7 4.5V16l-7-2.25V18L16 19.75v1.75l-4-1-4 1v-1.75L10.25 18v-4.25l-7 2.25v-2.25l7-4.5V5c0-1.5.75-2.5 1.75-2.5z"/></Line>;
}

export function MPlay(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M6 5.6c0-1.6 1.7-2.5 3-1.7l9.6 6.4a2 2 0 0 1 0 3.4L9 20.1c-1.3 .8-3-.1-3-1.7z"/></Line>;
}

export function MPlaylist(props: MIconProps) {
  return <Line {...props}><path d="M3.5 4.75h12M3.5 9.75h9M3.5 14.75h6M17.5 16.75V7.25l3 1.25"/><circle fill="currentColor" fillOpacity=".18" cx="15" cy="16.75" r="2.5"/></Line>;
}

export function MPlug(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M6.5 8.5h11V11a5.5 5.5 0 0 1-11 0z"/><path d="M9 8.5v-5M15 8.5v-5M12 16.5V21"/></Line>;
}

export function MPlus(props: MIconProps) {
  return <Line {...props}><path d="M12 5v14M5 12h14"/></Line>;
}

export function MPlusCircle(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></Line>;
}

export function MPodcast(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="10.5" r="2.25"/><path d="M7.8 14.2a5.6 5.6 0 1 1 8.4 0M6 15.8a8 8 0 1 1 12 0"/><path fill="currentColor" fillOpacity=".18" d="M10 17.25a2 2 0 0 1 4 0l-.5 3a1.5 1.5 0 0 1-3 0z"/></Line>;
}

export function MPower(props: MIconProps) {
  return <Line {...props}><path d="M12 3v8.5M7 6.2a8 8 0 1 0 10 0"/></Line>;
}

export function MPrinter(props: MIconProps) {
  return <Line {...props}><path d="M7 8.5V5a1.5 1.5 0 0 1 1.5-1.5h7A1.5 1.5 0 0 1 17 5v3.5"/><path fill="currentColor" fillOpacity=".18" stroke="none" d="M7 17H6a3 3 0 0 1-3-3v-2.5a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3V14a3 3 0 0 1-3 3h-1v-3.5H7z"/><path d="M7 17H6a3 3 0 0 1-3-3v-2.5a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3V14a3 3 0 0 1-3 3h-1"/><rect x="7" y="13.5" width="10" height="7" rx="1.75"/></Line>;
}

export function MPuzzle(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M8.75 5.5a2.25 2.25 0 0 1 4.5 0V7h2.5A1.5 1.5 0 0 1 17.25 8.5V11h1.25a2.25 2.25 0 0 1 0 4.5H17.25V19a1.5 1.5 0 0 1-1.5 1.5H5.25A1.5 1.5 0 0 1 3.75 19v-3.5H5.25A2.25 2.25 0 0 0 5.25 11H3.75V8.5A1.5 1.5 0 0 1 5.25 7h3.5z"/></Line>;
}

export function MQRCode(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3.5" y="3.5" width="6.75" height="6.75" rx="2"/><rect fill="currentColor" fillOpacity=".18" x="13.75" y="3.5" width="6.75" height="6.75" rx="2"/><rect fill="currentColor" fillOpacity=".18" x="3.5" y="13.75" width="6.75" height="6.75" rx="2"/><path d="M13.75 13.75h2.5v2.5M20.5 13.75v2.5M13.75 20.5v-1M17.25 20.5h3.25v-1"/></Line>;
}

export function MQuote(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3.75" y="6.5" width="6.5" height="6.5" rx="2.25"/><rect fill="currentColor" fillOpacity=".18" x="13.75" y="6.5" width="6.5" height="6.5" rx="2.25"/><path d="M10.25 10.75V13c0 2.6-1.4 4.2-3.75 4.75M20.25 10.75V13c0 2.6-1.4 4.2-3.75 4.75"/></Line>;
}

export function MRadio(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3" y="8.5" width="18" height="12" rx="3.5"/><path d="M6.5 8.5L17 3.5M14 12.5h3.5M14 16.5h3.5"/><circle cx="8.5" cy="14.5" r="2.5"/></Line>;
}

export function MReceipt(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5 4.6c0-.9 1-1.4 1.7-.8L8.5 5l2.2-1.5a2.3 2.3 0 0 1 2.6 0L15.5 5l1.8-1.2c.7-.6 1.7-.1 1.7.8v14.8c0 .9-1 1.4-1.7.8L15.5 19l-2.2 1.5a2.3 2.3 0 0 1-2.6 0L8.5 19l-1.8 1.2c-.7.6-1.7.1-1.7-.8z"/><path d="M9 9.75h6M9 13.75h4"/></Line>;
}

export function MRedo(props: MIconProps) {
  return <Line {...props}><path d="M15.5 4.5L20 9l-4.5 4.5M20 9H9.5a5.25 5.25 0 0 0 0 10.5H15"/></Line>;
}

export function MRefresh(props: MIconProps) {
  return <Line {...props}><path d="M20 11a8 8 0 0 0-14.3-4L4 9M4 4.5V9h4.5M4 13a8 8 0 0 0 14.3 4l1.7-2M20 19.5V15h-4.5"/></Line>;
}

export function MRepeat(props: MIconProps) {
  return <Line {...props}><path d="M4 11V9.5A3.5 3.5 0 0 1 7.5 6H20M17 3l3 3-3 3M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H4M7 15l-3 3 3 3"/></Line>;
}

export function MReply(props: MIconProps) {
  return <Line {...props}><path d="M9.5 5l-6 6 6 6M3.5 11H13a7.5 7.5 0 0 1 7.5 7.5"/></Line>;
}

export function MRobot(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="4" y="8.5" width="16" height="11.5" rx="3.5"/><path d="M12 8.5V5.5M1.75 13v3M22.25 13v3M10 16.75h4"/><path strokeWidth="2.5" d="M9 13.25h.01M15 13.25h.01"/><path strokeWidth="2.75" d="M12 4.5h.01"/></Line>;
}

export function MRocket(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12 2.75c3.3 2.2 5 5.4 5 9.2l-1.5 4.3h-7L7 11.95c0-3.8 1.7-7 5-9.2z"/><circle cx="12" cy="9.5" r="1.75"/><path d="M7.1 11.6l-2.6 2.9v4l4-2.25M16.9 11.6l2.6 2.9v4l-4-2.25M12 19v2.25"/></Line>;
}

export function MRotateLeft(props: MIconProps) {
  return <Line {...props}><path d="M4 4V8.5h4.5M4.6 8.35A8.25 8.25 0 1 1 3.75 12"/></Line>;
}

export function MRotateRight(props: MIconProps) {
  return <Line {...props}><path d="M20 4V8.5h-4.5M19.4 8.35A8.25 8.25 0 1 0 20.25 12"/></Line>;
}

export function MRoute(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="6" cy="18.5" r="2.5"/><circle fill="currentColor" fillOpacity=".18" cx="18" cy="5.5" r="2.5"/><path d="M8.5 18.5H16a3.25 3.25 0 0 0 0-6.5H8a3.25 3.25 0 0 1 0-6.5h7.5"/></Line>;
}

export function MRows(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3" y="4" width="18" height="16" rx="4"/><path d="M3 12h18"/></Line>;
}

export function MRSS(props: MIconProps) {
  return <Line {...props}><path d="M4.5 11a8.5 8.5 0 0 1 8.5 8.5M4.5 4.5a15 15 0 0 1 15 15"/><circle fill="currentColor" fillOpacity=".18" cx="6" cy="18" r="1.5"/></Line>;
}

export function MRuler(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M15.2 3.4a1.5 1.5 0 0 1 2.1 0l3.3 3.3a1.5 1.5 0 0 1 0 2.1L8.8 20.6a1.5 1.5 0 0 1-2.1 0l-3.3-3.3a1.5 1.5 0 0 1 0-2.1z"/><path d="M7 11.6l2 2M10 8.6l2.75 2.75M13 5.6l2 2"/></Line>;
}

export function MSave(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M4 7a3 3 0 0 1 3-3h8.3a3 3 0 0 1 2.1.9l1.7 1.7a3 3 0 0 1 .9 2.1V17a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/><path d="M8 4v3.25A1.25 1.25 0 0 0 9.25 8.5h4.5A1.25 1.25 0 0 0 15 7.25V4M7.5 20v-4.5A1.5 1.5 0 0 1 9 14h6a1.5 1.5 0 0 1 1.5 1.5V20"/></Line>;
}

export function MScale(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5.5 6.5L2.75 13a2.75 2.75 0 0 0 5.5 0z"/><path fill="currentColor" fillOpacity=".18" d="M18.5 6.5L15.75 13a2.75 2.75 0 0 0 5.5 0z"/><path d="M12 3.5v17M8 20.5h8M5.5 6.5c2.5 0 4-1 6.5-1s4 1 6.5 1"/></Line>;
}

export function MScan(props: MIconProps) {
  return <Line {...props}><path d="M8.5 3.75H6.75a3 3 0 0 0-3 3V8.5M15.5 3.75h1.75a3 3 0 0 1 3 3V8.5M20.25 15.5v1.75a3 3 0 0 1-3 3H15.5M8.5 20.25H6.75a3 3 0 0 1-3-3V15.5M7.5 12h9"/></Line>;
}

export function MScanFace(props: MIconProps) {
  return <Line {...props}><path d="M8.5 3.75H6.75a3 3 0 0 0-3 3V8.5M15.5 3.75h1.75a3 3 0 0 1 3 3V8.5M20.25 15.5v1.75a3 3 0 0 1-3 3H15.5M8.5 20.25H6.75a3 3 0 0 1-3-3V15.5M9 9.25v1M15 9.25v1M12.25 9.25V12.5h-.75M9 15.25c1.8 1.4 4.2 1.4 6 0"/></Line>;
}

export function MScissors(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="6.5" cy="6.5" r="2.75"/><circle fill="currentColor" fillOpacity=".18" cx="6.5" cy="17.5" r="2.75"/><path d="M8.65 15.75L20 6.5M8.65 8.25l3.6 2.9M15 13.4l5 4.1"/></Line>;
}

export function MSearch(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="10.75" cy="10.75" r="6.75"/><path d="M20.5 20.5l-4.9-4.9"/></Line>;
}

export function MSend(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M20.8 4.6L14.9 20a1.2 1.2 0 0 1-2.2.1l-2.9-5.9-5.9-2.9A1.2 1.2 0 0 1 4 9.1l15.4-5.9a1.1 1.1 0 0 1 1.4 1.4z"/><path d="M9.8 14.2l4.2-4.2"/></Line>;
}

export function MServer(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3.5" y="4" width="17" height="7" rx="2.5"/><rect fill="currentColor" fillOpacity=".18" x="3.5" y="13" width="17" height="7" rx="2.5"/><path strokeWidth="2.5" d="M7.25 7.5h.01M7.25 16.5h.01"/><path d="M11.5 7.5h5M11.5 16.5h5"/></Line>;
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

export function MShieldAlert(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M11.3 3.2a2 2 0 0 1 1.4 0l6 2.2A2 2 0 0 1 20 7.3V12c0 4.4-3.2 7.4-8 9-4.8-1.6-8-4.6-8-9V7.3a2 2 0 0 1 1.3-1.9z"/><path d="M12 8v4.25"/><path strokeWidth="2.5" d="M12 15.75h.01"/></Line>;
}

export function MShieldX(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M11.3 3.2a2 2 0 0 1 1.4 0l6 2.2A2 2 0 0 1 20 7.3V12c0 4.4-3.2 7.4-8 9-4.8-1.6-8-4.6-8-9V7.3a2 2 0 0 1 1.3-1.9z"/><path d="M9.75 9.75l4.5 4.5M14.25 9.75l-4.5 4.5"/></Line>;
}

export function MShip(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M3.5 12.75l8.5-3 8.5 3-1.6 4.5H5.1z"/><path d="M6.5 11.7V7.5A1.5 1.5 0 0 1 8 6h8A1.5 1.5 0 0 1 17.5 7.5v4.2M12 6v-3M3 20.25c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 4.5 0 3-1 4.5 0"/></Line>;
}

export function MShuffle(props: MIconProps) {
  return <Line {...props}><path d="M3 7h2.6a4 4 0 0 1 3.3 1.7l4.2 6.1a4 4 0 0 0 3.3 1.7H21M3 16.5h2.6a4 4 0 0 0 3.3-1.7l.6-.9M12.5 9.6l.6-.9A4 4 0 0 1 16.4 7H21M18 4l3 3-3 3M18 13.5l3 3-3 3"/></Line>;
}

export function MSitemap(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="9" y="3" width="6" height="5" rx="1.75"/><rect fill="currentColor" fillOpacity=".18" x="2.75" y="16" width="6" height="5" rx="1.75"/><rect fill="currentColor" fillOpacity=".18" x="15.25" y="16" width="6" height="5" rx="1.75"/><path d="M12 8v4M5.75 16v-1.5a2.5 2.5 0 0 1 2.5-2.5h7.5a2.5 2.5 0 0 1 2.5 2.5V16"/></Line>;
}

export function MSkipBack(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M19 6.4c0-1.4-1.5-2.2-2.7-1.4l-8.2 5.5a1.8 1.8 0 0 0 0 3l8.2 5.5c1.2 .8 2.7 0 2.7-1.4z"/><path d="M5 5v14"/></Line>;
}

export function MSkipForward(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5 6.4C5 5 6.5 4.2 7.7 5l8.2 5.5a1.8 1.8 0 0 1 0 3L7.7 19c-1.2 .8-2.7 0-2.7-1.4z"/><path d="M19 5v14"/></Line>;
}

export function MSliders(props: MIconProps) {
  return <Line {...props}><path d="M3.5 7.5h6M15.5 7.5h5M3.5 16.5h3M12.5 16.5h8"/><circle fill="currentColor" fillOpacity=".18" cx="12.5" cy="7.5" r="3"/><circle fill="currentColor" fillOpacity=".18" cx="9.5" cy="16.5" r="3"/></Line>;
}

export function MSmile(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><path strokeWidth="2.25" d="M9 9.75h.01M15 9.75h.01"/><path d="M8.25 14c1 1.5 2.3 2.2 3.75 2.2s2.75-.7 3.75-2.2"/></Line>;
}

export function MSnowflake(props: MIconProps) {
  return <Line {...props}><path d="M12 12L12 2.75M9.75 4.25L12 6.5L14.25 4.25M12 12L20.01 7.37M17.59 6.18L16.76 9.25L19.84 10.07M12 12L20.01 16.63M19.84 13.93L16.76 14.75L17.59 17.82M12 12L12 21.25M14.25 19.75L12 17.5L9.75 19.75M12 12L3.99 16.63M6.41 17.82L7.24 14.75L4.16 13.93M12 12L3.99 7.37M4.16 10.07L7.24 9.25L6.41 6.18"/></Line>;
}

export function MSort(props: MIconProps) {
  return <Line {...props}><path d="M7 5v14M3.5 15.5L7 19l3.5-3.5M13.5 6h7M13.5 12h5M13.5 18h3"/></Line>;
}

export function MSparkles(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M10 4.5c.7 4.6 2.4 6.3 7 7-4.6.7-6.3 2.4-7 7-.7-4.6-2.4-6.3-7-7 4.6-.7 6.3-2.4 7-7z"/><path d="M18.5 3v4M16.5 5h4M18.75 17.25v3.5M17 19h3.5"/></Line>;
}

export function MSpeaker(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="5.5" y="2.75" width="13" height="18.5" rx="3.5"/><circle cx="12" cy="14.5" r="3.25"/><path strokeWidth="2.5" d="M12 7h.01"/></Line>;
}

export function MSquare(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="4" y="4" width="16" height="16" rx="4"/></Line>;
}

export function MStar(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12 3.3L14.76 8.9L20.94 9.8L16.47 14.15L17.53 20.3L12 17.4L6.47 20.3L7.53 14.15L3.06 9.8L9.24 8.9z"/></Line>;
}

export function MStop(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="5" y="5" width="14" height="14" rx="3.5"/></Line>;
}

export function MStore(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5 11.5v6a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-6"/><path d="M5.4 3.5h13.2a1 1 0 0 1 1 .7L21 8.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0l1.4-4.3a1 1 0 0 1 1-.7zM9.75 20.5V17.25a2.25 2.25 0 0 1 4.5 0v3.25"/></Line>;
}

export function MStrikethrough(props: MIconProps) {
  return <Line {...props}><path d="M4 12h16M16.5 7.5c-.5-2-2.2-3-4.5-3-2.6 0-4.5 1.3-4.5 3.4 0 1 .4 1.8 1.2 2.4M7.25 16c.5 2.2 2.4 3.5 4.9 3.5 2.7 0 4.6-1.4 4.6-3.6 0-.6-.1-1-.4-1.5"/></Line>;
}

export function MSubtitle(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3" y="5" width="18" height="14" rx="3.5"/><path d="M6.75 11.5h3M12.75 11.5h4.5M6.75 15h5.5M15.25 15h2"/></Line>;
}

export function MSun(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="4.25"/><path d="M12 4.6L12 2.75M17.23 6.77L18.54 5.46M19.4 12L21.25 12M17.23 17.23L18.54 18.54M12 19.4L12 21.25M6.77 17.23L5.46 18.54M4.6 12L2.75 12M6.77 6.77L5.46 5.46"/></Line>;
}

export function MTable(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" stroke="none" d="M3 9.5V8a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v1.5z"/><rect x="3" y="4" width="18" height="16" rx="4"/><path d="M3 9.5h18M3 14.75h18M9.5 9.5V20"/></Line>;
}

export function MTablet(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="4.5" y="2.75" width="15" height="18.5" rx="3"/><path d="M10.5 18h3"/></Line>;
}

export function MTag(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M3.5 5.5a2 2 0 0 1 2-2h5.7a3 3 0 0 1 2.1.9l6.6 6.6a2.5 2.5 0 0 1 0 3.5l-5.4 5.4a2.5 2.5 0 0 1-3.5 0l-6.6-6.6a3 3 0 0 1-.9-2.1z"/><path strokeWidth="2.75" d="M8.25 8.25h.01"/></Line>;
}

export function MTarget(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle fill="currentColor" stroke="none" cx="12" cy="12" r="1.5"/></Line>;
}

export function MTerminal(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3" y="4" width="18" height="16" rx="4"/><path d="M7.5 9l3 3-3 3M13 15h3.5"/></Line>;
}

export function MText(props: MIconProps) {
  return <Line {...props}><path d="M4 5.5h16M4 9.85h11M4 14.15h16M4 18.5h7"/></Line>;
}

export function MThermometer(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M9 5.25a3 3 0 0 1 6 0v7.6a5 5 0 1 1-6 0z"/><path d="M12 8.5v6.5"/><circle fill="currentColor" stroke="none" cx="12" cy="16.85" r="2"/></Line>;
}

export function MThumbsDown(props: MIconProps) {
  return <Line {...props}><g transform="matrix(1 0 0 -1 0 24)"><path fill="currentColor" fillOpacity=".18" d="M8 10.5l3.4-6.7a2.2 2.2 0 0 1 3 2.2l-.4 3.5h4a2.5 2.5 0 0 1 2.4 3l-1.2 5.5a3 3 0 0 1-2.9 2.5H8z"/><path d="M8 10.5H5A1.5 1.5 0 0 0 3.5 12v7A1.5 1.5 0 0 0 5 20.5h3"/></g></Line>;
}

export function MThumbsUp(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M8 10.5l3.4-6.7a2.2 2.2 0 0 1 3 2.2l-.4 3.5h4a2.5 2.5 0 0 1 2.4 3l-1.2 5.5a3 3 0 0 1-2.9 2.5H8z"/><path d="M8 10.5H5A1.5 1.5 0 0 0 3.5 12v7A1.5 1.5 0 0 0 5 20.5h3"/></Line>;
}

export function MTicket(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M3 8.5A2.5 2.5 0 0 1 5.5 6h13A2.5 2.5 0 0 1 21 8.5v1a2.5 2.5 0 0 0 0 5v1a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 15.5v-1a2.5 2.5 0 0 0 0-5z"/><path strokeWidth="2" d="M14 9.25h.01M14 12h.01M14 14.75h.01"/></Line>;
}

export function MTimer(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="13.5" r="7.5"/><path d="M12 13.5l2.75-2.75M9.5 2.75h5M12 2.75V6"/></Line>;
}

export function MToggleOff(props: MIconProps) {
  return <Line {...props}><rect x="2.5" y="6.5" width="19" height="11" rx="5.5"/><circle fill="currentColor" fillOpacity=".18" cx="8" cy="12" r="2.5"/></Line>;
}

export function MToggleOn(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="2.5" y="6.5" width="19" height="11" rx="5.5"/><circle fill="currentColor" stroke="none" cx="16" cy="12" r="3"/></Line>;
}

export function MTrain(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="5.5" y="3" width="13" height="14.5" rx="4"/><path d="M5.5 10.5h13M12 3v7.5M8.5 17.5L6 21M15.5 17.5L18 21"/><path strokeWidth="2.5" d="M9 14h.01M15 14h.01"/></Line>;
}

export function MTranslate(props: MIconProps) {
  return <Line {...props}><path d="M3 6h10.5M8.25 3.5V6M11.25 6c-.8 4-3.7 7.3-7.5 9M5.5 9c1.2 2.4 3 4.2 5.25 5.25M12 20.5l4.25-10 4.25 10M13.4 17.25h5.7"/></Line>;
}

export function MTrash(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M5.5 7l.8 10.7a3 3 0 0 0 3 2.8h5.4a3 3 0 0 0 3-2.8L18.5 7"/><path d="M3.5 7h17M9 6.5l.4-1.6a2 2 0 0 1 1.9-1.4h1.4a2 2 0 0 1 1.9 1.4l.4 1.6M10 11.5V16M14 11.5V16"/></Line>;
}

export function MTree(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M12 2.75L17 9h-2l4 5.5H5L9 9H7z"/><path d="M12 14.5V21"/></Line>;
}

export function MTrendingDown(props: MIconProps) {
  return <Line {...props}><path d="M3 7.5l5.1 5.1a1.5 1.5 0 0 0 2.1 0l2.6-2.6a1.5 1.5 0 0 1 2.1 0l6.1 6.5M15.5 16.5H21V11"/></Line>;
}

export function MTrendingUp(props: MIconProps) {
  return <Line {...props}><path d="M3 16.5l5.1-5.1a1.5 1.5 0 0 1 2.1 0l2.6 2.6a1.5 1.5 0 0 0 2.1 0L21 7.5M15.5 7.5H21V13"/></Line>;
}

export function MTrophy(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M7 3.5h10v6a5 5 0 0 1-10 0z"/><path d="M7 5.5H4.75a1 1 0 0 0-1 1c0 2.5 1.3 4 3.6 4.25M17 5.5h2.25a1 1 0 0 1 1 1c0 2.5-1.3 4-3.6 4.25M12 14.5v3M8 20.5a3 3 0 0 1 3-3h2a3 3 0 0 1 3 3z"/></Line>;
}

export function MTruck(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M4.75 17A2.25 2.25 0 0 1 2.5 14.75V7A2.5 2.5 0 0 1 5 4.5h7A2.5 2.5 0 0 1 14.5 7v10H9.25"/><path d="M14.5 9h2.9a2.5 2.5 0 0 1 2.1 1.1l1.6 2.4a2.5 2.5 0 0 1 .4 1.4V15a2 2 0 0 1-2 2h-.25"/><circle cx="7" cy="17.5" r="2.25"/><circle cx="17" cy="17.5" r="2.25"/></Line>;
}

export function MTV(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="2.75" y="7.75" width="18.5" height="12.5" rx="3"/><path d="M8 3.75l4 4 4-4"/></Line>;
}

export function MType(props: MIconProps) {
  return <Line {...props}><path d="M5 7.5v-2a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v2M12 4.5v15M9 19.5h6"/></Line>;
}

export function MUmbrella(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M3 13a9 9 0 0 1 18 0z"/><path d="M12 4V2.75M12 13v6a2.25 2.25 0 0 0 4.5 0"/></Line>;
}

export function MUnderline(props: MIconProps) {
  return <Line {...props}><path d="M6.5 4v6.5a5.5 5.5 0 0 0 11 0V4M5 20.5h14"/></Line>;
}

export function MUndo(props: MIconProps) {
  return <Line {...props}><path d="M8.5 4.5L4 9l4.5 4.5M4 9h10.5a5.25 5.25 0 0 1 0 10.5H9"/></Line>;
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

export function MUserCheck(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="9.5" cy="8" r="4"/><path fill="currentColor" fillOpacity=".18" d="M2.85 20.25c-.4 0-.6-.2-.6-.5.5-3.3 3.5-5 7.25-5s6.75 1.7 7.25 5c0 .3-.2.5-.6.5z"/><path d="M15.75 11.25l2 2 3.5-3.9"/></Line>;
}

export function MUserCircle(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.4 18.9c.8-2.4 3-3.65 5.6-3.65s4.8 1.25 5.6 3.65"/></Line>;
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

export function MUserX(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="9.5" cy="8" r="4"/><path fill="currentColor" fillOpacity=".18" d="M2.85 20.25c-.4 0-.6-.2-.6-.5.5-3.3 3.5-5 7.25-5s6.75 1.7 7.25 5c0 .3-.2.5-.6.5z"/><path d="M16.5 8.75l4.5 4.5M21 8.75l-4.5 4.5"/></Line>;
}

export function MUsers(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="9" cy="8.5" r="3.75"/><path fill="currentColor" fillOpacity=".18" d="M3.1 19.5c-.4 0-.6-.2-.6-.5.5-3 3.2-4.7 6.5-4.7s6 1.7 6.5 4.7c0 .3-.2.5-.6.5z"/><path d="M15.5 5.1a3.6 3.6 0 0 1 0 6.8M18 14.9c1.9.7 3.2 2.2 3.5 4.4"/></Line>;
}

export function MUtensils(props: MIconProps) {
  return <Line {...props}><path d="M4.5 3v4.5a3 3 0 0 0 6 0V3M7.5 3v18M19.5 14.5V21"/><path fill="currentColor" fillOpacity=".18" d="M19.5 3v11.5h-4.5V9c0-3.2 1.7-5.4 4.5-6z"/></Line>;
}

export function MVerified(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M15.06 4.61A3.4 3.4 0 0 1 19.39 8.94A3.4 3.4 0 0 1 19.39 15.06A3.4 3.4 0 0 1 15.06 19.39A3.4 3.4 0 0 1 8.94 19.39A3.4 3.4 0 0 1 4.61 15.06A3.4 3.4 0 0 1 4.61 8.94A3.4 3.4 0 0 1 8.94 4.61A3.4 3.4 0 0 1 15.06 4.61z"/><path d="M8.6 12.2l2.3 2.3 4.5-4.6"/></Line>;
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

export function MVolumeLow(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M3 10.5a2 2 0 0 1 2-2h2.2L11 5.2c.8-.7 2-.1 2 .9v11.8c0 1-1.2 1.6-2 .9l-3.8-3.3H5a2 2 0 0 1-2-2z"/><path d="M16.5 9a4.2 4.2 0 0 1 0 6"/></Line>;
}

export function MVolumeOff(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M3 10.5a2 2 0 0 1 2-2h2.2L11 5.2c.8-.7 2-.1 2 .9v11.8c0 1-1.2 1.6-2 .9l-3.8-3.3H5a2 2 0 0 1-2-2z"/><path d="M16.75 9.75l4.5 4.5M21.25 9.75l-4.5 4.5"/></Line>;
}

export function MWallet(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M3 6.5a2.5 2.5 0 0 0 2.5 2.5H18a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z"/><path d="M3 6.5a2.5 2.5 0 0 1 2.5-2.5H16a2 2 0 0 1 2 2v3"/><path strokeWidth="2.75" d="M16.75 14.5h.01"/></Line>;
}

export function MWallpaper(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3" y="3.5" width="18" height="13.5" rx="3.5"/><circle cx="8" cy="8" r="1.4"/><path d="M6.5 17l5.9-5.6a2.4 2.4 0 0 1 3.3 0l4.3 4.1M12 17v3.5M8 20.5h8"/></Line>;
}

export function MWand(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M13.2 8.3a1.77 1.77 0 0 1 2.5 2.5L6.2 20.3a1.77 1.77 0 0 1-2.5-2.5z"/><path d="M11 10.5l2.5 2.5M19 3v3.5M17.25 4.75h3.5M19.5 13.5v3M18 15h3M8.5 3.5v3M7 5h3"/></Line>;
}

export function MWarning(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M10.1 4.6a2.2 2.2 0 0 1 3.8 0l7 12.2a2.2 2.2 0 0 1-1.9 3.3H5a2.2 2.2 0 0 1-1.9-3.3z"/><path d="M12 9v4.25"/><path strokeWidth="2.5" d="M12 16.5h.01"/></Line>;
}

export function MWatch(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="6" y="6" width="12" height="12" rx="3.5"/><path d="M8.5 6L9 3.8a1.3 1.3 0 0 1 1.3-1.05h3.4A1.3 1.3 0 0 1 15 3.8l.5 2.2M8.5 18l.5 2.2a1.3 1.3 0 0 0 1.3 1.05h3.4A1.3 1.3 0 0 0 15 20.2l.5-2.2M12 9.5V12l1.5 1"/></Line>;
}

export function MWaveform(props: MIconProps) {
  return <Line {...props}><path d="M4 10v4M8 6.5v11M12 3.5v17M16 7.5v9M20 10v4"/></Line>;
}

export function MWifi(props: MIconProps) {
  return <Line {...props}><path d="M2.75 8.75a13.5 13.5 0 0 1 18.5 0M5.75 12.25a9 9 0 0 1 12.5 0M8.75 15.65a4.6 4.6 0 0 1 6.5 0"/><path strokeWidth="2.5" d="M12 18.75h.01"/></Line>;
}

export function MWifiLow(props: MIconProps) {
  return <Line {...props}><path strokeOpacity=".25" d="M2.75 8.75a13.5 13.5 0 0 1 18.5 0M5.75 12.25a9 9 0 0 1 12.5 0"/><path d="M8.75 15.65a4.6 4.6 0 0 1 6.5 0"/><path strokeWidth="2.5" d="M12 18.75h.01"/></Line>;
}

export function MWifiOff(props: MIconProps) {
  return <Line {...props}><path d="M3.5 3.5l17 17M2.75 8.75A13.5 13.5 0 0 1 4.41 7.42M8.54 5.53A13.5 13.5 0 0 1 21.25 8.75M5.75 12.25A9 9 0 0 1 7.77 10.78M12.76 9.76A9 9 0 0 1 18.25 12.25M8.75 15.65A4.6 4.6 0 0 1 11.35 14.35"/><path strokeWidth="2.5" d="M12 18.75h.01"/></Line>;
}

export function MWind(props: MIconProps) {
  return <Line {...props}><path d="M3 8.5h10.25a2.75 2.75 0 1 0-2.6-3.6M3 12.5h15.25a2.75 2.75 0 1 1-2.6 3.6M3 16.5h6.75a2.25 2.25 0 1 1-2.1 3"/></Line>;
}

export function MWorkflow(props: MIconProps) {
  return <Line {...props}><rect fill="currentColor" fillOpacity=".18" x="3" y="3.5" width="7" height="7" rx="2.25"/><rect fill="currentColor" fillOpacity=".18" x="14" y="13.5" width="7" height="7" rx="2.25"/><path d="M6.5 10.5V14a3 3 0 0 0 3 3H14"/></Line>;
}

export function MWrench(props: MIconProps) {
  return <Line {...props}><path fill="currentColor" fillOpacity=".18" d="M20.2 7.6a5.25 5.25 0 0 1-7 6.2l-5.9 5.9a2.12 2.12 0 0 1-3-3l5.9-5.9a5.25 5.25 0 0 1 6.2-7l-3 3 .75 3.05 3.05.75z"/></Line>;
}

export function MZoomIn(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="10.75" cy="10.75" r="6.75"/><path d="M20.5 20.5l-4.9-4.9M10.75 8v5.5M8 10.75h5.5"/></Line>;
}

export function MZoomOut(props: MIconProps) {
  return <Line {...props}><circle fill="currentColor" fillOpacity=".18" cx="10.75" cy="10.75" r="6.75"/><path d="M20.5 20.5l-4.9-4.9M8 10.75h5.5"/></Line>;
}
