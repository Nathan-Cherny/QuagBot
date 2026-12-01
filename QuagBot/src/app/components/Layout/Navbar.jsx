"use client";

import { useSyncExternalStore } from "react";
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import UserMenu from '../User/UserMenu';
import {
  isTeacherMode,
  subscribeToTeacherMode,
} from "@/lib/teacherMode";

import { Home, CircleQuestionMark } from 'lucide-react';

function Navbar() {
  const iconSize = 16
  const pathname = usePathname()
  const teacherMode = useSyncExternalStore(
    subscribeToTeacherMode,
    isTeacherMode,
    () => false,
  );

  return (
    <header className="flex shrink-0 items-center justify-between gap-2 border-b border-important-border/20 bg-navbar-bg px-4 py-2">
      <div className='flex shrink-0 items-center gap-2'>
        <span className="text-[1.05rem] font-semibold">QuagBot</span>
        <Image className="size-9 object-contain" src="/QuagBotLogo.png" width={36} height={36} alt="" />
      </div>
      <nav className="flex items-center gap-2 sm:gap-4">
        <NavbarLink href={teacherMode ? "/teacherdash" : "/"} name="Home" pn={pathname} icon={<Home size={iconSize} />} />
        <NavbarLink href="/about" name="About" pn={pathname} icon={<CircleQuestionMark size={iconSize} />} />
      </nav>
      <UserMenu name="Account" />
    </header>
  );
}

// The active link gets a fading underline drawn with ::after.
const LINK_BASE = "flex items-center gap-[5px] text-[0.9rem] text-text-muted hover:text-text"
const LINK_ACTIVE = "relative after:absolute after:bottom-[-6px] after:left-0 after:h-[2px] after:w-full after:bg-[linear-gradient(to_right,transparent,black_25%,black_75%,transparent)]"

function NavbarLink({ href, name, pn, icon }) {
  return <a href={href} className={`${LINK_BASE} ${pn == href ? LINK_ACTIVE : ""}`.trim()} title={name}>{icon}<span className="max-[480px]:sr-only">{name}</span></a>
}

export default Navbar;
