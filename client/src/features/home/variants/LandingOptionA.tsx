import { useEffect, useRef, useState } from 'react';
import { Box, Button, Chip, Container, Stack, Typography } from '@mui/material';
import { ArrowDown, ArrowRight, Flame, HelpCircle, Star } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { Link } from 'react-router';
import { useI18n } from '../../../app/i18n/i18nContext';
import { useAccount } from '../../../lib/hooks/useAccount';
import LandingHeader from '../components/LandingHeader';
import LandingFooter, { LandingBentoSection } from '../components/LandingFooter';
import {
  CommunityNotesWidget,
  OzymandiasXRayWidget,
  ReleaseRadarWidget,
  RetroactiveDateWidget,
} from '../components/InteractiveMiniWidgets';
import AiAssistantDemoWidget from '../components/AiAssistantDemoWidget';
import { AccentText, HeroAiStrip } from '../components/HeroAiStrip';
import { CANONICAL_SCENES } from '../data/landingShowcaseData';
import { useDynamicShowcase } from '../hooks/useDynamicShowcase';

export default function LandingOptionA() {
  const { t } = useI18n();
  const { currentUser } = useAccount();
  const { heroCards } = useDynamicShowcase();
  const prefersReducedMotion = useReducedMotion();
  const [activeChapter, setActiveChapter] = useState(0);
  const chapterRefs = useRef<(HTMLDivElement | null)[]>([]);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 26,
    restDelta: 0.001,
  });

  useEffect(() => {
    const elements = chapterRefs.current.filter((el): el is HTMLDivElement => el !== null);
    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute('data-chapter-index'));
            if (!Number.isNaN(idx)) setActiveChapter(idx);
          }
        }
      },
      { rootMargin: '-34% 0px -38% 0px', threshold: 0.05 },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const chapters = [
    {
      num: '01',
      eyebrow: t('storyCh1Eyebrow'),
      title: t('storyCh1Title'),
      body: t('storyCh1Body'),
      caption: t('storyCh1Caption'),
      scene: CANONICAL_SCENES.strangerThingsBackdrop,
      pains: [],
      accent: 'var(--brand-secondary)',
      ctaTo: '/ai' as string | null,
      renderStage: () => <AiAssistantDemoWidget />,
    },
    {
      num: '02',
      eyebrow: t('storyCh2Eyebrow'),
      title: t('storyCh2Title'),
      body: t('storyCh2Body'),
      caption: t('storyCh2Caption'),
      scene: CANONICAL_SCENES.severanceBackdrop,
      pains: [t('storyCh2Pain1'), t('storyCh2Pain2'), t('storyCh2Pain3')],
      accent: 'var(--brand-secondary)',
      ctaTo: null as string | null,
      renderStage: () => (
        <Stack spacing={1.5}>
          {/* Canonical Severance wide frame header */}
          <Box
            sx={{
              position: 'relative',
              height: 112,
              borderRadius: 'var(--radius-lg)',
              overflow: 'hidden',
              border: '1px solid var(--border-structural)',
            }}
          >
            <Box
              component="img"
              src={CANONICAL_SCENES.severanceBackdrop}
              alt="Severance"
              sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
            <Box
              sx={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(180deg, rgba(12,14,19,0.22) 0%, rgba(12,14,19,0.88) 100%)',
                p: 1.5,
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
              }}
            >
              <Typography variant="caption" sx={{ color: '#f4f2ee', fontWeight: 600 }}>
                {t('storyCh2Caption')}
              </Typography>
            </Box>
          </Box>
          <ReleaseRadarWidget />
        </Stack>
      ),
    },
    {
      num: '03',
      eyebrow: t('storyCh3Eyebrow'),
      title: t('storyCh3Title'),
      body: t('storyCh3Body'),
      caption: t('storyCh3Caption'),
      scene: CANONICAL_SCENES.ozymandiasHero,
      pains: [],
      accent: 'var(--brand-primary-text)',
      ctaTo: null as string | null,
      renderStage: () => <OzymandiasXRayWidget />,
    },
    {
      num: '04',
      eyebrow: t('storyCh4Eyebrow'),
      title: t('storyCh4Title'),
      body: t('storyCh4Body'),
      caption: t('storyCh4Caption'),
      scene: CANONICAL_SCENES.theBoysBackdrop,
      pains: [],
      accent: 'var(--accent-rating)',
      ctaTo: null as string | null,
      renderStage: () => <CommunityNotesWidget />,
    },
    {
      num: '05',
      eyebrow: t('storyCh5Eyebrow'),
      title: t('storyCh5Title'),
      body: t('storyCh5Body'),
      caption: t('storyCh5Caption'),
      scene: CANONICAL_SCENES.lostBackdrop,
      pains: [],
      accent: 'var(--status-completed-fg)',
      ctaTo: null as string | null,
      renderStage: () => <RetroactiveDateWidget />,
    },
  ];

  const scrollToChapter = (idx: number) => {
    setActiveChapter(idx);
    chapterRefs.current[idx]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--surface-canvas)',
        color: 'var(--text-primary)',
        overflowX: 'clip',
      }}
    >
      <LandingHeader storyHref="#story" featuresHref="#bento" />

      {/* 60fps GPU Scroll Progress Hairline */}
      {!prefersReducedMotion && (
        <motion.div
          style={{
            scaleX,
            position: 'fixed',
            top: 'var(--navbar-height)',
            left: 0,
            right: 0,
            height: 2,
            transformOrigin: '0% 50%',
            backgroundColor: 'var(--brand-primary)',
            zIndex: 110,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Atmospheric Editorial Hero */}
      <Box
        component="section"
        sx={{
          position: 'relative',
          pt: { xs: 5, md: 7.5 },
          pb: { xs: 6, md: 8 },
          overflow: 'hidden',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        {/* Subtle Canonical Widescreen Backdrop Glow */}
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url(${CANONICAL_SCENES.breakingBadBackdrop})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center 25%',
            opacity: 0.16,
            filter: 'blur(2px) saturate(1.1)',
            pointerEvents: 'none',
          }}
        />
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(ellipse 68% 54% at 50% 0%, var(--brand-primary-soft) 0%, transparent 65%), linear-gradient(180deg, transparent 0%, var(--surface-canvas) 92%)',
            pointerEvents: 'none',
          }}
        />

        <Container maxWidth="lg" sx={{ position: 'relative', textAlign: 'center', px: { xs: 2, sm: 3 } }}>
          <Box>
            <Typography
              variant="caption"
              sx={{
                display: 'inline-block',
                mb: 1.75,
                px: 1.5,
                py: 0.45,
                borderRadius: 'var(--radius-pill)',
                backgroundColor: 'var(--surface-card)',
                border: '1px solid var(--border-structural)',
                color: 'var(--brand-secondary)',
                fontSize: '0.7rem',
                fontWeight: 700,
                letterSpacing: '0.11em',
                textTransform: 'uppercase',
              }}
            >
              {t('homeBadge')}
            </Typography>

            <Typography
              variant="h1"
              sx={{
                fontFamily: 'var(--font-display)',
                fontWeight: 800,
                fontSize: { xs: '2.15rem', sm: '3.05rem', md: '3.65rem' },
                lineHeight: 1.06,
                letterSpacing: '-0.032em',
                maxWidth: 860,
                mx: 'auto',
                textWrap: 'balance',
              }}
            >
              {t('homeHeroTitle1')}{' '}
              <Box component="span" sx={{ color: 'var(--brand-primary-text)' }}>
                {t('homeHeroTitle2')}
              </Box>
            </Typography>

            <Typography
              variant="body1"
              sx={{
                mt: 2.25,
                mb: 3.5,
                maxWidth: 670,
                mx: 'auto',
                fontSize: { xs: '0.98rem', md: '1.1rem' },
                lineHeight: 1.62,
                color: 'var(--text-secondary)',
              }}
            >
              {t('homeHeroSubtitle')}
            </Typography>

            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.25}
              sx={{ justifyContent: 'center', alignItems: 'center' }}
            >
              <Button
                component={Link}
                to={currentUser ? '/dashboard' : '/register'}
                variant="contained"
                size="large"
                endIcon={<ArrowRight size={17} />}
                sx={{
                  width: { xs: '100%', sm: 'auto' },
                  px: 3.75,
                  py: 1.3,
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.96rem',
                  backgroundColor: 'var(--brand-primary)',
                  color: 'var(--brand-primary-fg)',
                  '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
                }}
              >
                {currentUser ? t('homeCtaDashboard') : t('homeCtaPrimary')}
              </Button>
              <Button
                href="#story"
                variant="outlined"
                size="large"
                endIcon={<ArrowDown size={16} />}
                sx={{
                  width: { xs: '100%', sm: 'auto' },
                  px: 3,
                  py: 1.3,
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.94rem',
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--surface-card)',
                  color: 'var(--text-primary)',
                  '&:hover': { backgroundColor: 'var(--surface-card-hover)' },
                }}
              >
                {t('homeHeroScrollHint')}
              </Button>
            </Stack>

            <HeroAiStrip />
          </Box>

          {/* Wide 6-Poster Editorial Filmstrip (3 Anchors + 3 Live Dynamic Trending) */}
          <Box
            sx={{
              mt: { xs: 4, md: 5 },
              display: 'grid',
              gridTemplateColumns: {
                xs: 'repeat(3, minmax(0, 1fr))',
                md: 'repeat(6, minmax(0, 1fr))',
              },
              gap: { xs: 1.25, sm: 1.75 },
              textAlign: 'left',
            }}
          >
            {heroCards.map((item) => (
              <Box key={item.id}>
                <Box
                  className="dual-cue-card"
                  sx={{
                    overflow: 'hidden',
                    transition: 'transform 200ms var(--ease-standard), border-color 150ms ease',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      borderColor: 'var(--border-strong)',
                    },
                  }}
                >
                  <Box sx={{ position: 'relative', aspectRatio: '2 / 3', width: '100%', overflow: 'hidden', backgroundColor: 'var(--surface-subblock)' }}>
                    <Box
                      component="img"
                      src={item.poster}
                      alt={item.title}
                      sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                    {item.isTrending && (
                      <Box
                        sx={{
                          position: 'absolute',
                          top: 7,
                          left: 7,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 0.35,
                          px: 0.7,
                          py: 0.22,
                          borderRadius: 'var(--radius-xs)',
                          backgroundColor: 'rgba(14, 16, 22, 0.86)',
                          border: '1px solid var(--brand-primary-border)',
                          color: '#ff8b7a',
                          fontSize: '0.62rem',
                          fontWeight: 800,
                          letterSpacing: '0.03em',
                          backdropFilter: 'blur(6px)',
                        }}
                      >
                        <Flame size={10} />
                        {t('homeTrendingBadge')}
                      </Box>
                    )}
                    <Box
                      sx={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        bottom: 0,
                        pt: 3,
                        pb: 0.75,
                        px: 0.85,
                        background: 'var(--scrim-poster-bottom)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <Box
                        className="tabular-nums"
                        sx={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 0.25,
                          color: 'var(--accent-rating)',
                          fontSize: '0.66rem',
                          fontWeight: 700,
                        }}
                      >
                        <Star size={9} fill="currentColor" />
                        {item.rating}
                      </Box>
                      <Typography variant="caption" className="tabular-nums" sx={{ fontSize: '0.65rem', fontWeight: 700, color: '#f4f2ee' }}>
                        {item.progress ?? item.year}
                      </Typography>
                    </Box>
                    {item.pct !== undefined && (
                      <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, backgroundColor: 'rgba(255,255,255,0.2)' }}>
                        <Box sx={{ height: '100%', width: `${item.pct}%`, backgroundColor: item.statusColor }} />
                      </Box>
                    )}
                  </Box>
                  <Box sx={{ px: 1, py: 0.75 }}>
                    <Typography variant="caption" noWrap sx={{ display: 'block', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-primary)' }}>
                      {item.title}
                    </Typography>
                    <Typography variant="caption" sx={{ fontSize: '0.66rem', fontWeight: 600, color: item.statusColor }}>
                      {item.isTrending
                        ? item.mediaType === 'movie'
                          ? t('badgeMovie')
                          : t('badgeSeries')
                        : t(item.statusKey)}
                    </Typography>
                  </Box>
                </Box>
              </Box>
            ))}
          </Box>
        </Container>
      </Box>

      {/* STICKY SPLIT-SCREEN 4-CHAPTER SCROLLYTELLING */}
      <Box id="story" component="section" sx={{ py: { xs: 5, md: 9 } }}>
        <Container maxWidth="xl" sx={{ px: { xs: 2, sm: 3, lg: 5 } }}>
          {/* Quick Chapter Stepper */}
          <Stack
            direction="row"
            spacing={1}
            sx={{
              mb: { xs: 3, md: 5 },
              justifyContent: 'center',
              flexWrap: 'wrap',
              gap: 1,
            }}
          >
            {chapters.map((ch, idx) => {
              const active = idx === activeChapter;
              return (
                <Chip
                  key={ch.num}
                  clickable
                  onClick={() => scrollToChapter(idx)}
                  label={`${ch.num} · ${ch.eyebrow.split('·')[1]?.trim() ?? ch.eyebrow}`}
                  className="tabular-nums"
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.74rem',
                    backgroundColor: active ? 'var(--brand-primary-soft)' : 'var(--surface-card)',
                    color: active ? 'var(--brand-primary-text)' : 'var(--text-secondary)',
                    border: `1px solid ${active ? 'var(--brand-primary-border)' : 'var(--border-structural)'}`,
                  }}
                />
              );
            })}
          </Stack>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 5fr) minmax(0, 7fr)' },
              gap: { xs: 4, md: 6 },
              alignItems: 'start',
            }}
          >
            {/* LEFT COLUMN — Scrolling Narrative Chapters */}
            <Box>
              {chapters.map((ch, idx) => {
                const isActive = idx === activeChapter;
                return (
                  <Box
                    key={ch.num}
                    ref={(el: HTMLDivElement | null) => {
                      chapterRefs.current[idx] = el;
                    }}
                    data-chapter-index={idx}
                    onClick={() => setActiveChapter(idx)}
                    sx={{
                      minHeight: { xs: 'auto', md: '66vh' },
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'center',
                      py: { xs: 3, md: 4 },
                      pl: { xs: 2, md: 3 },
                      borderLeft: {
                        xs: `2px solid ${ch.accent}`,
                        md: `3px solid ${isActive ? ch.accent : 'var(--border-structural)'}`,
                      },
                      opacity: { xs: 1, md: isActive ? 1 : 0.42 },
                      transition: 'opacity 260ms ease, border-color 260ms ease',
                      cursor: { md: 'pointer' },
                    }}
                  >
                    <Typography
                      variant="caption"
                      className="tabular-nums"
                      sx={{
                        fontWeight: 800,
                        letterSpacing: '0.1em',
                        color: ch.accent,
                        fontSize: '0.72rem',
                        mb: 1.25,
                      }}
                    >
                      {ch.eyebrow}
                    </Typography>

                    <Typography
                      variant="h3"
                      sx={{
                        fontFamily: 'var(--font-display)',
                        fontWeight: 700,
                        fontSize: { xs: '1.45rem', sm: '1.85rem', lg: '2.15rem' },
                        lineHeight: 1.16,
                        letterSpacing: '-0.025em',
                        color: 'var(--text-primary)',
                        mb: 1.75,
                      }}
                    >
                      <AccentText
                        text={ch.title}
                        color="var(--brand-primary-text)"
                      />
                    </Typography>

                    <Typography
                      variant="body1"
                      sx={{
                        color: 'var(--text-secondary)',
                        lineHeight: 1.7,
                        fontSize: { xs: '0.94rem', md: '1.02rem' },
                        maxWidth: 520,
                      }}
                    >
                      {ch.body}
                    </Typography>

                    {/* Relatable Pain Bubbles on Chapter 1 */}
                    {ch.pains.length > 0 && (
                      <Stack spacing={0.85} sx={{ mt: 2.25, maxWidth: 440 }}>
                        {ch.pains.map((pain) => (
                          <Box
                            key={pain}
                            sx={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 0.85,
                              px: 1.35,
                              py: 0.75,
                              borderRadius: 'var(--radius-sm)',
                              backgroundColor: 'var(--surface-card)',
                              border: '1px solid var(--border-structural)',
                              width: 'fit-content',
                            }}
                          >
                            <HelpCircle size={14} color="var(--brand-primary-text)" />
                            <Typography variant="caption" sx={{ fontWeight: 600, fontSize: '0.78rem', color: 'var(--text-primary)' }}>
                              {pain}
                            </Typography>
                          </Box>
                        ))}
                      </Stack>
                    )}

                    {ch.ctaTo && (
                      <Box sx={{ mt: 2.25 }}>
                        <Button
                          component={Link}
                          to={ch.ctaTo}
                          variant="outlined"
                          size="small"
                          endIcon={<ArrowRight size={15} />}
                          sx={{
                            borderColor: 'var(--brand-secondary-border)',
                            backgroundColor: 'var(--brand-secondary-soft)',
                            color: 'var(--brand-secondary)',
                            fontWeight: 700,
                            px: 2,
                            py: 0.75,
                          }}
                        >
                          {t('storyCh1Cta')}
                        </Button>
                      </Box>
                    )}

                    {/* Mobile Inline Stage (clean vertical stack, zero touch conflict!) */}
                    <Box sx={{ display: { xs: 'block', md: 'none' }, mt: 2.5 }}>
                      {ch.renderStage()}
                    </Box>
                  </Box>
                );
              })}
            </Box>

            {/* RIGHT COLUMN — Pinned Sticky Visual Stage (Desktop md+) */}
            <Box
              sx={{
                display: { xs: 'none', md: 'block' },
                position: 'sticky',
                top: 'calc(var(--navbar-height) + 28px)',
              }}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeChapter}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -14, scale: 0.99 }}
                  transition={{ duration: 0.32, ease: [0.2, 0, 0, 1] }}
                >
                  {chapters[activeChapter].renderStage()}
                </motion.div>
              </AnimatePresence>
            </Box>
          </Box>
        </Container>
      </Box>

      <LandingBentoSection />
      <LandingFooter />
    </Box>
  );
}
