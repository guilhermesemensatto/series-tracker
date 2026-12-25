import { useRef, useState } from 'react';
import { Box, Button, Chip, Container, Stack, Typography } from '@mui/material';
import { ArrowDown, ArrowRight, Film, Flame, HelpCircle, Star } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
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

gsap.registerPlugin(ScrollTrigger);

export default function LandingOptionB() {
  const { t } = useI18n();
  const { currentUser } = useAccount();
  const { heroCards } = useDynamicShowcase();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activeChapter, setActiveChapter] = useState(0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Subtle Ken Burns zoom on hero backdrop tied smoothly to native scroll
        gsap.to('.cinema-hero-bg', {
          scale: 1.1,
          yPercent: 6,
          ease: 'none',
          scrollTrigger: {
            trigger: '.cinema-hero-section',
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });

        // Per-chapter scrubbed Ken Burns + crisp card entrance (GPU transform/opacity only)
        const chapters = gsap.utils.toArray<HTMLElement>('.cinema-chapter');
        chapters.forEach((chapterEl, idx) => {
          const bg = chapterEl.querySelector('.cinema-chapter-bg');
          const widget = chapterEl.querySelector('.cinema-chapter-widget');

          if (bg) {
            gsap.fromTo(
              bg,
              { scale: 1.03, yPercent: -3 },
              {
                scale: 1.12,
                yPercent: 4,
                ease: 'none',
                scrollTrigger: {
                  trigger: chapterEl,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: true,
                },
              },
            );
          }

          if (widget) {
            gsap.fromTo(
              widget,
              { y: 22 },
              {
                y: 0,
                duration: 0.5,
                ease: 'power2.out',
                scrollTrigger: {
                  trigger: chapterEl,
                  start: 'top 88%',
                  once: true,
                },
              },
            );
          }

          ScrollTrigger.create({
            trigger: chapterEl,
            start: 'top 52%',
            end: 'bottom 48%',
            onEnter: () => setActiveChapter(idx),
            onEnterBack: () => setActiveChapter(idx),
          });
        });

        requestAnimationFrame(() => ScrollTrigger.refresh());
      });

      return () => mm.revert();
    },
    { scope: containerRef },
  );

  const cinemaChapters = [
    {
      id: 'cinema-ch-1',
      num: '01',
      showTag: 'MCP PROTOCOL · OAUTH 2.1 · 15 TOOLS',
      eyebrow: t('storyCh1Eyebrow'),
      title: t('storyCh1Title'),
      body: t('storyCh1Body'),
      backdrop: CANONICAL_SCENES.strangerThingsBackdrop,
      pains: [],
      accent: '#2ec4b6',
      ctaTo: '/ai' as string | null,
      widget: <AiAssistantDemoWidget />,
    },
    {
      id: 'cinema-ch-2',
      num: '02',
      showTag: 'SEVERANCE · S02E09',
      eyebrow: t('storyCh2Eyebrow'),
      title: t('storyCh2Title'),
      body: t('storyCh2Body'),
      backdrop: CANONICAL_SCENES.severanceBackdrop,
      pains: [t('storyCh2Pain1'), t('storyCh2Pain2'), t('storyCh2Pain3')],
      accent: '#2ec4b6',
      ctaTo: null as string | null,
      widget: <ReleaseRadarWidget />,
    },
    {
      id: 'cinema-ch-3',
      num: '03',
      showTag: 'BREAKING BAD · S05E14 "OZYMANDIAS"',
      eyebrow: t('storyCh3Eyebrow'),
      title: t('storyCh3Title'),
      body: t('storyCh3Body'),
      backdrop: CANONICAL_SCENES.ozymandiasHero,
      pains: [],
      accent: '#ff8b7a',
      ctaTo: null as string | null,
      widget: <OzymandiasXRayWidget />,
    },
    {
      id: 'cinema-ch-4',
      num: '04',
      showTag: 'THE BOYS · REVIEWS & COMMUNITY',
      eyebrow: t('storyCh4Eyebrow'),
      title: t('storyCh4Title'),
      body: t('storyCh4Body'),
      backdrop: CANONICAL_SCENES.theBoysBackdrop,
      pains: [],
      accent: '#f5b841',
      ctaTo: null as string | null,
      widget: <CommunityNotesWidget />,
    },
    {
      id: 'cinema-ch-5',
      num: '05',
      showTag: 'LOST · 2004–2010 · 118 EPISODES',
      eyebrow: t('storyCh5Eyebrow'),
      title: t('storyCh5Title'),
      body: t('storyCh5Body'),
      backdrop: CANONICAL_SCENES.lostBackdrop,
      pains: [],
      accent: '#3dd68c',
      ctaTo: null as string | null,
      widget: <RetroactiveDateWidget />,
    },
  ];

  const jumpTo = (id: string, idx: number) => {
    setActiveChapter(idx);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <Box
      ref={containerRef}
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

      {/* Right-Edge Floating Chapter Rail (Desktop lg+) */}
      <Stack
        spacing={1}
        sx={{
          display: { xs: 'none', lg: 'flex' },
          position: 'fixed',
          right: 20,
          top: '50%',
          transform: 'translateY(-50%)',
          zIndex: 90,
          p: 0.75,
          borderRadius: 'var(--radius-pill)',
          backgroundColor: 'rgba(14, 16, 22, 0.72)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(255, 255, 255, 0.14)',
        }}
      >
        {cinemaChapters.map((ch, idx) => {
          const active = activeChapter === idx;
          return (
            <Box
              key={ch.id}
              component="button"
              type="button"
              onClick={() => jumpTo(ch.id, idx)}
              aria-label={ch.eyebrow}
              className="tabular-nums"
              sx={{
                width: 30,
                height: 30,
                borderRadius: '50%',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.68rem',
                fontWeight: 800,
                backgroundColor: active ? 'var(--brand-primary)' : 'transparent',
                color: active ? '#ffffff' : 'rgba(244, 242, 238, 0.65)',
                transition: 'background-color 180ms ease, color 180ms ease',
                '&:hover': { color: '#ffffff' },
              }}
            >
              {ch.num}
            </Box>
          );
        })}
      </Stack>

      {/* FULL-BLEED THEATER HERO */}
      <Box
        className="cinema-hero-section"
        component="section"
        sx={{
          position: 'relative',
          minHeight: { xs: '74vh', md: '86vh' },
          display: 'flex',
          alignItems: 'center',
          overflow: 'hidden',
          backgroundColor: '#0c0e13',
        }}
      >
        <Box
          className="cinema-hero-bg"
          aria-hidden="true"
          sx={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url(${CANONICAL_SCENES.breakingBadBackdrop})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center 22%',
            willChange: 'transform',
          }}
        />
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(90deg, rgba(10,12,17,0.94) 0%, rgba(10,12,17,0.78) 52%, rgba(10,12,17,0.52) 100%), linear-gradient(180deg, rgba(10,12,17,0.25) 0%, rgba(10,12,17,0.92) 100%)',
          }}
        />

        <Container maxWidth="xl" sx={{ position: 'relative', zIndex: 2, py: { xs: 7, md: 10 }, px: { xs: 2.5, sm: 4, lg: 6 } }}>
          <Box sx={{ maxWidth: 740 }}>
            <Chip
              icon={<Film size={13} />}
              label={t('homeBadge')}
              size="small"
              sx={{
                mb: 2.25,
                fontWeight: 700,
                fontSize: '0.7rem',
                letterSpacing: '0.09em',
                backgroundColor: 'rgba(17, 19, 24, 0.78)',
                color: '#2ec4b6',
                border: '1px solid rgba(46, 196, 182, 0.45)',
                '& .MuiChip-icon': { color: '#2ec4b6' },
              }}
            />

            <Typography
              variant="h1"
              sx={{
                fontFamily: 'var(--font-display)',
                fontWeight: 800,
                fontSize: { xs: '2.25rem', sm: '3.25rem', md: '4.1rem' },
                lineHeight: 1.04,
                letterSpacing: '-0.035em',
                color: '#f4f2ee',
                textWrap: 'balance',
              }}
            >
              {t('homeHeroTitle1')}{' '}
              <Box component="span" sx={{ color: '#ff8b7a' }}>
                {t('homeHeroTitle2')}
              </Box>
            </Typography>

            <Typography
              variant="body1"
              sx={{
                mt: 2.5,
                mb: 4,
                maxWidth: 620,
                fontSize: { xs: '1rem', md: '1.14rem' },
                lineHeight: 1.65,
                color: 'rgba(244, 242, 238, 0.84)',
              }}
            >
              {t('homeHeroSubtitle')}
            </Typography>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <Button
                component={Link}
                to={currentUser ? '/dashboard' : '/register'}
                variant="contained"
                size="large"
                endIcon={<ArrowRight size={17} />}
                sx={{
                  px: 3.75,
                  py: 1.35,
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.98rem',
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
                  px: 3,
                  py: 1.35,
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.95rem',
                  color: '#f4f2ee',
                  borderColor: 'rgba(244, 242, 238, 0.38)',
                  backgroundColor: 'rgba(17, 19, 24, 0.52)',
                  backdropFilter: 'blur(8px)',
                  '&:hover': {
                    borderColor: '#f4f2ee',
                    backgroundColor: 'rgba(17, 19, 24, 0.78)',
                  },
                }}
              >
                {t('homeHeroScrollHint')}
              </Button>
            </Stack>

            <HeroAiStrip darkOverlay align="left" />
          </Box>

          {/* Compact 6-Card Dynamic Showcase Strip inside Cinema Hero */}
          <Box
            sx={{
              mt: { xs: 5, md: 6 },
              display: 'grid',
              gridTemplateColumns: {
                xs: 'repeat(3, minmax(0, 1fr))',
                md: 'repeat(6, minmax(0, 1fr))',
              },
              gap: { xs: 1.25, sm: 1.5 },
            }}
          >
            {heroCards.map((item) => (
              <Box
                key={item.id}
                sx={{
                  borderRadius: 'var(--radius-md)',
                  overflow: 'hidden',
                  backgroundColor: 'rgba(18, 21, 28, 0.82)',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  backdropFilter: 'blur(8px)',
                  transition: 'transform 180ms ease, border-color 180ms ease',
                  '&:hover': {
                    transform: 'translateY(-3px)',
                    borderColor: 'rgba(255, 255, 255, 0.32)',
                  },
                }}
              >
                <Box sx={{ position: 'relative', aspectRatio: '2 / 3', width: '100%' }}>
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
                        top: 6,
                        left: 6,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 0.3,
                        px: 0.65,
                        py: 0.2,
                        borderRadius: 'var(--radius-xs)',
                        backgroundColor: 'rgba(14, 16, 22, 0.86)',
                        border: '1px solid rgba(232, 93, 74, 0.5)',
                        color: '#ff8b7a',
                        fontSize: '0.6rem',
                        fontWeight: 800,
                      }}
                    >
                      <Flame size={9} />
                      {t('homeTrendingBadge')}
                    </Box>
                  )}
                  <Box
                    sx={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      bottom: 0,
                      pt: 2.5,
                      pb: 0.6,
                      px: 0.75,
                      background: 'linear-gradient(180deg, transparent 0%, rgba(10,12,16,0.92) 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <Box className="tabular-nums" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.25, color: '#f5b841', fontSize: '0.64rem', fontWeight: 700 }}>
                      <Star size={9} fill="currentColor" />
                      {item.rating}
                    </Box>
                    <Typography variant="caption" className="tabular-nums" sx={{ fontSize: '0.62rem', fontWeight: 700, color: '#f4f2ee' }}>
                      {item.progress ?? item.year}
                    </Typography>
                  </Box>
                </Box>
                <Box sx={{ px: 0.9, py: 0.65 }}>
                  <Typography variant="caption" noWrap sx={{ display: 'block', fontWeight: 700, fontSize: '0.72rem', color: '#f4f2ee' }}>
                    {item.title}
                  </Typography>
                  <Typography variant="caption" sx={{ fontSize: '0.63rem', fontWeight: 600, color: item.isTrending ? '#2ec4b6' : '#a7aebc' }}>
                    {item.isTrending
                      ? item.mediaType === 'movie'
                        ? t('badgeMovie')
                        : t('badgeSeries')
                      : t(item.statusKey)}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Box>
        </Container>
      </Box>

      {/* FULL-BLEED CINEMA CHAPTERS */}
      <Box id="story">
        {cinemaChapters.map((ch, idx) => {
          const reverseOnDesktop = idx % 2 === 1;
          return (
            <Box
              key={ch.id}
              id={ch.id}
              className="cinema-chapter"
              component="section"
              sx={{
                position: 'relative',
                minHeight: { xs: 'auto', md: '88vh' },
                display: 'flex',
                alignItems: 'center',
                overflow: 'hidden',
                py: { xs: 7, md: 10 },
                backgroundColor: '#0c0e13',
                borderTop: '1px solid rgba(255, 255, 255, 0.1)',
              }}
            >
              {/* Scrubbed Full-Bleed Canonical Scene */}
              <Box
                className="cinema-chapter-bg"
                aria-hidden="true"
                sx={{
                  position: 'absolute',
                  inset: 0,
                  backgroundImage: `url(${ch.backdrop})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  willChange: 'transform',
                }}
              />

              {/* High-Contrast Cinema Scrim (WCAG AAA legibility over any frame) */}
              <Box
                aria-hidden="true"
                sx={{
                  position: 'absolute',
                  inset: 0,
                  background: reverseOnDesktop
                    ? 'linear-gradient(270deg, rgba(10,12,17,0.92) 0%, rgba(10,12,17,0.82) 48%, rgba(10,12,17,0.68) 100%)'
                    : 'linear-gradient(90deg, rgba(10,12,17,0.92) 0%, rgba(10,12,17,0.82) 48%, rgba(10,12,17,0.68) 100%)',
                }}
              />

              <Container maxWidth="xl" sx={{ position: 'relative', zIndex: 2, pl: { xs: 2.25, sm: 4, lg: 6 }, pr: { xs: 2.25, sm: 4, lg: 9 } }}>
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', md: 'repeat(12, minmax(0, 1fr))' },
                    gap: { xs: 4, md: 5 },
                    alignItems: 'center',
                  }}
                >
                  {/* Narrative Column */}
                  <Box
                    sx={{
                      gridColumn: { xs: 'span 1', md: 'span 5' },
                      order: { xs: 1, md: reverseOnDesktop ? 2 : 1 },
                    }}
                  >
                    <Typography
                      variant="caption"
                      className="tabular-nums"
                      sx={{
                        display: 'inline-block',
                        px: 1.25,
                        py: 0.35,
                        mb: 1.5,
                        borderRadius: 'var(--radius-xs)',
                        backgroundColor: 'rgba(10, 12, 17, 0.72)',
                        border: '1px solid rgba(255, 255, 255, 0.18)',
                        color: ch.accent,
                        fontWeight: 800,
                        fontSize: '0.68rem',
                        letterSpacing: '0.1em',
                      }}
                    >
                      {ch.showTag}
                    </Typography>

                    <Typography
                      variant="overline"
                      sx={{
                        display: 'block',
                        color: 'rgba(244, 242, 238, 0.72)',
                        fontWeight: 700,
                        letterSpacing: '0.12em',
                        lineHeight: 1.4,
                        mb: 1,
                      }}
                    >
                      {ch.eyebrow}
                    </Typography>

                    <Typography
                      variant="h2"
                      sx={{
                        fontFamily: 'var(--font-display)',
                        fontWeight: 800,
                        fontSize: { xs: '1.65rem', sm: '2.1rem', lg: '2.55rem' },
                        lineHeight: 1.12,
                        letterSpacing: '-0.028em',
                        color: '#f4f2ee',
                        mb: 2,
                      }}
                    >
                      <AccentText
                        text={ch.title}
                        color="#ff8b7a"
                      />
                    </Typography>

                    <Typography
                      variant="body1"
                      sx={{
                        color: 'rgba(244, 242, 238, 0.84)',
                        lineHeight: 1.7,
                        fontSize: { xs: '0.96rem', md: '1.04rem' },
                      }}
                    >
                      {ch.body}
                    </Typography>

                    {ch.pains.length > 0 && (
                      <Stack spacing={0.85} sx={{ mt: 2.5 }}>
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
                              backgroundColor: 'rgba(14, 16, 22, 0.78)',
                              border: '1px solid rgba(255, 255, 255, 0.16)',
                              width: 'fit-content',
                            }}
                          >
                            <HelpCircle size={14} color={ch.accent} />
                            <Typography variant="caption" sx={{ fontWeight: 600, fontSize: '0.78rem', color: '#f4f2ee' }}>
                              {pain}
                            </Typography>
                          </Box>
                        ))}
                      </Stack>
                    )}
                    {ch.ctaTo && (
                      <Box sx={{ mt: 2.5 }}>
                        <Button
                          component={Link}
                          to={ch.ctaTo}
                          variant="outlined"
                          size="medium"
                          endIcon={<ArrowRight size={15} />}
                          sx={{
                            color: '#f4f2ee',
                            borderColor: 'rgba(46, 196, 182, 0.6)',
                            backgroundColor: 'rgba(46, 196, 182, 0.14)',
                            fontWeight: 700,
                            px: 2.25,
                            '&:hover': {
                              borderColor: '#2ec4b6',
                              backgroundColor: 'rgba(46, 196, 182, 0.24)',
                            },
                          }}
                        >
                          {t('storyCh1Cta')}
                        </Button>
                      </Box>
                    )}
                  </Box>

                  {/* Floating Interactive Product Widget Column */}
                  <Box
                    className="cinema-chapter-widget"
                    sx={{
                      gridColumn: { xs: 'span 1', md: 'span 7' },
                      order: { xs: 2, md: reverseOnDesktop ? 1 : 2 },
                    }}
                  >
                    <Box
                      sx={{
                        p: { xs: 0.65, sm: 1 },
                        borderRadius: 'var(--radius-xl)',
                        backgroundColor: 'rgba(255, 255, 255, 0.08)',
                        backdropFilter: 'blur(12px)',
                        border: '1px solid rgba(255, 255, 255, 0.16)',
                        boxShadow: '0 24px 64px rgba(0, 0, 0, 0.55)',
                      }}
                    >
                      {ch.widget}
                    </Box>
                  </Box>
                </Box>
              </Container>
            </Box>
          );
        })}
      </Box>

      <LandingBentoSection />
      <LandingFooter />
    </Box>
  );
}
