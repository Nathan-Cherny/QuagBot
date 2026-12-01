import Image from 'next/image';

function Footer() {
  return (
    <footer className="flex shrink-0 items-center justify-around border-t border-border bg-surface px-space-5 py-1.5 text-center text-[0.8rem]">
      <span>&copy; {new Date().getFullYear()} QuagBot</span>
      <a href="https://github.com/Nathan-Cherny/QuagBot" target="_blank" rel="noopener noreferrer" aria-label="QuagBot on GitHub">
        <Image src="/GitHub_Invertocat_Logo.svg.webp" width={24} height={24} alt="" />
      </a>
    </footer>
  );
}

export default Footer;
