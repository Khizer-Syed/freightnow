import Link from 'next/link';
import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';
import s from './PublicPage.module.css';

// Layout for the public content pages: shared header, a navy banner with breadcrumb, title and
// intro (optionally over a photo, `image`), the page content on the light canvas, and the shared footer.
export default function PublicPage({ crumbs = [], kicker, title, intro, children, wide = false, showTalk = true, image }) {
  return (
    <div className={s.page}>
      <SiteHeader />
      <section className={`${s.banner} ${image ? s.bannerPhoto : ''}`} style={image ? { '--banner-img': `url(${image})` } : undefined}>
        <div className={`${s.inner} ${wide ? s.wide : ''}`}>
          {crumbs.length > 0 && (
            <nav className={s.crumbs} aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              {crumbs.map(c => (
                <span key={c.label}><span aria-hidden="true">/</span>{c.href ? <Link href={c.href}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}</span>
              ))}
            </nav>
          )}
          {kicker && <p className={s.kicker}>{kicker}</p>}
          <h1>{title}</h1>
          {intro && <p className={s.intro}>{intro}</p>}
        </div>
      </section>
      <main className={`${s.main} ${wide ? s.wide : ''}`}>{children}</main>
      <SiteFooter showTalk={showTalk} />
    </div>
  );
}
