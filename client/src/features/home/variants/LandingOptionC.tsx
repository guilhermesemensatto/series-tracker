import { useState } from 'react';
import { Box, Button, Chip, Container, Stack, Typography } from '@mui/material';
import {
  ArrowRight,
  Bot,
  CalendarClock,
  CalendarRange,
  CheckCircle2,
  Clock,
  Layers,
  Play,
  Sparkles,
  Tv,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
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

type PlaygroundTab = 'ai' | 'radar' | 'xray' | 'history';

export default function LandingOptionC() {
  const { t } = useI18n();
  const { currentUser } = useAccount();
  const prefersReducedMotion = useReducedMotion();
  const [tab, setTab] = useState<PlaygroundTab>('xray');

  const tabs: { id: PlaygroundTab; label: string; icon: typeof CalendarClock; highlight?: boolean }[] = [
    { id: 'ai', label: t('homePlayTabAi'), icon: Bot, highlight: true },
    { id: 'radar', label: t('homePlayTabRadar'), icon: CalendarClock },
    { id: 'xray', label: t('homePlayTabXray'), icon: Sparkles },
    { id: 'history', label: t('homePlayTabHistory'), icon: CalendarRange },
  ];

  const storyBeats = [
    {
      num: '02',
      eyebrow: t('storyCh2Eyebrow'),
      title: t('storyCh2Title'),
      body: t('storyCh2Body'),
      caption: t('storyCh2Caption'),
      still: CANONICAL_SCENES.severanceStill,
      accent: 'var(--brand-secondary)',
    },
    {
      num: '03',
      eyebrow: t('storyCh3Eyebrow'),
      title: t('storyCh3Title'),
      body: t('storyCh3Body'),
      caption: t('storyCh3Caption'),
      still: CANONICAL_SCENES.ozymandiasHero,
      accent: 'var(--brand-primary-text)',
    },
    {
      num: '04',
      eyebrow: t('storyCh4Eyebrow'),
      title: t('storyCh4Title'),
      body: t('storyCh4Body'),
      caption: t('storyCh4Caption'),
      still: CANONICAL_SCENES.theBoysStill,
      accent: 'var(--accent-rating)',
    },
    {
      num: '05',
      eyebrow: t('storyCh5Eyebrow'),
      title: t('storyCh5Title'),
      body: t('storyCh5Body'),
      caption: t('storyCh5Caption'),
      still: CANONICAL_SCENES.lostStill,
      accent: 'var(--status-completed-fg)',
    },
  ];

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

      {/* PRODUCT-FIRST HERO WITH LIVE INTERACTIVE PLAYGROUND */}
      <Box
        component="section"
        sx={{
          position: 'relative',
          pt: { xs: 4.5, md: 6 },
          pb: { xs: 6, md: 8 },
          background:
            'radial-gradient(ellipse 72% 45% at 50% 0%, var(--brand-primary-soft) 0%, transparent 70%)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <Container maxWidth="xl" sx={{ px: { xs: 2, sm: 3, lg: 5 } }}>
          {/* Compact Confident Headline */}
          <Box sx={{ textAlign: 'center', maxWidth: 820, mx: 'auto', mb: { xs: 4, md: 5 } }}>
            <Chip
              icon={<Play size={11} fill="currentColor" />}
              label={t('homePlayBadge')}
              size="small"
              sx={{
                mb: 1.75,
                fontWeight: 700,
                fontSize: '0.68rem',
                letterSpacing: '0.09em',
                backgroundColor: 'var(--brand-secondary-soft)',
                color: 'var(--brand-secondary)',
                border: '1px solid var(--brand-secondary-border)',
                '& .MuiChip-icon': { color: 'var(--brand-secondary)' },
              }}
            />

            <Typography
              variant="h1"
              sx={{
                fontFamily: 'var(--font-display)',
                fontWeight: 800,
                fontSize: { xs: '2rem', sm: '2.9rem', md: '3.45rem' },
                lineHeight: 1.07,
                letterSpacing: '-0.032em',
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
                mt: 1.75,
                mb: 3,
                maxWidth: 660,
                mx: 'auto',
                fontSize: { xs: '0.96rem', md: '1.05rem' },
                lineHeight: 1.6,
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
                  px: 3.5,
                  py: 1.25,
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--brand-primary)',
                  color: 'var(--brand-primary-fg)',
                  '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
                }}
              >
                {currentUser ? t('homeCtaDashboard') : t('homeCtaPrimary')}
              </Button>
              {!currentUser && (
                <Button
                  component={Link}
                  to="/login"
                  variant="outlined"
                  size="large"
                  sx={{
                    width: { xs: '100%', sm: 'auto' },
                    px: 3,
                    py: 1.25,
                    borderRadius: 'var(--radius-md)',
                    borderColor: 'var(--border-strong)',
                    backgroundColor: 'var(--surface-card)',
                    color: 'var(--text-primary)',
                    '&:hover': { backgroundColor: 'var(--surface-card-hover)' },
                  }}
                >
                  {t('homeCtaSecondary')}
                </Button>
              )}
            </Stack>

            <HeroAiStrip />
          </Box>

          {/* LIVE BROWSER-FRAMED INTERACTIVE WORKSPACE PLAYGROUND */}
          <Box
            className="dual-cue-card"
            sx={{
              maxWidth: 1120,
              mx: 'auto',
              overflow: 'hidden',
              boxShadow: 'var(--shadow-elevated)',
              borderColor: 'var(--border-strong)',
            }}
          >
            {/* Window Top Chrome Bar + Interactive Tab Switcher */}
            <Box
              sx={{
                px: { xs: 1.5, sm: 2.25 },
                py: 1.25,
                backgroundColor: 'var(--surface-subblock)',
                borderBottom: '1px solid var(--border-structural)',
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                alignItems: { xs: 'stretch', sm: 'center' },
                justifyContent: 'space-between',
                gap: 1.25,
              }}
            >
              <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center' }}>
                <Stack direction="row" spacing={0.6}>
                  <Box sx={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#ef4444', opacity: 0.75 }} />
                  <Box sx={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#f59e0b', opacity: 0.75 }} />
                  <Box sx={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#10b981', opacity: 0.75 }} />
                </Stack>
                <Typography
                  variant="caption"
                  className="tabular-nums"
                  sx={{
                    ml: 1,
                    px: 1.1,
                    py: 0.25,
                    borderRadius: 'var(--radius-xs)',
                    backgroundColor: 'var(--surface-card)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-muted)',
                    fontSize: '0.7rem',
                    fontFamily: 'monospace',
                  }}
                >
                  seriestracker / {tab === 'radar' ? 'dashboard' : tab === 'xray' ? 'shows / 1396 / xray' : tab === 'history' ? 'stats' : 'ai-mcp'}
                </Typography>
              </Stack>

              <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.75 }}>
                {tabs.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <Button
                      key={item.id}
                      size="small"
                      onClick={() => setTab(item.id)}
                      startIcon={<Icon size={14} />}
                      sx={{
                        px: 1.5,
                        py: 0.55,
                        fontSize: '0.76rem',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: active
                          ? 'var(--brand-primary)'
                          : item.highlight
                            ? 'var(--brand-secondary-soft)'
                            : 'var(--surface-card)',
                        color: active
                          ? 'var(--brand-primary-fg)'
                          : item.highlight
                            ? 'var(--brand-secondary)'
                            : 'var(--text-secondary)',
                        border: `1px solid ${
                          active
                            ? 'var(--brand-primary)'
                            : item.highlight
                              ? 'var(--brand-secondary-border)'
                              : 'var(--border-structural)'
                        }`,
                        '&:hover': {
                          backgroundColor: active ? 'var(--brand-primary-hover)' : 'var(--surface-card-hover)',
                          color: active ? 'var(--brand-primary-fg)' : 'var(--text-primary)',
                        },
                      }}
                    >
                      {item.label}
                    </Button>
                  );
                })}
              </Stack>
            </Box>

            {/* Live KPI Micro-Ribbon */}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)' },
                borderBottom: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--surface-card)',
              }}
            >
              {[
                { icon: Layers, label: t('kpiWatching'), value: '2', color: 'var(--brand-secondary)' },
                { icon: CheckCircle2, label: t('kpiCompleted'), value: '15', color: 'var(--status-completed-fg)' },
                { icon: Tv, label: t('kpiWatchedEps'), value: '1,036', color: 'var(--status-plan-fg)' },
                { icon: Clock, label: t('kpiWatchTime'), value: '21d 10h', color: 'var(--accent-rating)' },
              ].map((stat, idx) => {
                const Icon = stat.icon;
                return (
                  <Box
                    key={stat.label}
                    sx={{
                      px: 2,
                      py: 1.25,
                      borderRight: idx < 3 ? '1px solid var(--border-subtle)' : 'none',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.15,
                    }}
                  >
                    <Icon size={16} color={stat.color} />
                    <Box>
                      <Typography variant="caption" sx={{ display: 'block', fontSize: '0.67rem', color: 'var(--text-muted)', lineHeight: 1.1 }}>
                        {stat.label}
                      </Typography>
                      <Typography variant="subtitle2" className="tabular-nums" sx={{ fontWeight: 800, fontSize: '0.92rem' }}>
                        {stat.value}
                      </Typography>
                    </Box>
                  </Box>
                );
              })}
            </Box>

            {/* Playground Stage Content */}
            <Box sx={{ p: { xs: 1.75, sm: 2.75 }, backgroundColor: 'var(--surface-canvas)' }}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={tab}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                >
                  {tab === 'radar' && <ReleaseRadarWidget />}
                  {tab === 'xray' && (
                    <Box
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 7fr) minmax(0, 5fr)' },
                        gap: 2,
                        alignItems: 'start',
                      }}
                    >
                      <OzymandiasXRayWidget />
                      <Stack spacing={2}>
                        <Box className="dual-cue-card" sx={{ p: 2.25 }}>
                          <Typography
                            variant="caption"
                            sx={{ fontWeight: 800, letterSpacing: '0.1em', color: 'var(--brand-primary-text)' }}
                          >
                            {t('storyCh3Eyebrow')}
                          </Typography>
                          <Typography variant="h6" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, mt: 0.75, mb: 1 }}>
                            <AccentText
                              text={t('storyCh3Title')}
                              color="var(--brand-primary-text)"
                            />
                          </Typography>
                          <Typography variant="body2" sx={{ color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                            {t('storyCh3Body')}
                          </Typography>
                        </Box>
                        <CommunityNotesWidget />
                      </Stack>
                    </Box>
                  )}
                  {tab === 'history' && (
                    <Box
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
                        gap: 2,
                      }}
                    >
                      <RetroactiveDateWidget />
                      <CommunityNotesWidget />
                    </Box>
                  )}
                  {tab === 'ai' && (
                    <Box
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 7fr) minmax(0, 5fr)' },
                        gap: 2,
                        alignItems: 'start',
                      }}
                    >
                      <AiAssistantDemoWidget showExploreLink={false} />
                      <Box className="dual-cue-card" sx={{ p: 2.5, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                        <Typography
                          variant="caption"
                          sx={{ fontWeight: 800, letterSpacing: '0.1em', color: 'var(--brand-secondary)' }}
                        >
                          {t('storyCh1Eyebrow')}
                        </Typography>
                        <Typography variant="h6" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>
                          <AccentText
                            text={t('storyCh1Title')}
                            color="var(--brand-primary-text)"
                          />
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                          {t('storyCh1Body')}
                        </Typography>
                        <Box sx={{ pt: 0.5 }}>
                          <Button
                            component={Link}
                            to="/ai"
                            variant="contained"
                            size="small"
                            endIcon={<ArrowRight size={14} />}
                            sx={{
                              backgroundColor: 'var(--brand-primary)',
                              color: 'var(--brand-primary-fg)',
                              '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
                            }}
                          >
                            {t('storyCh1Cta')}
                          </Button>
                        </Box>
                      </Box>
                    </Box>
                  )}
                </motion.div>
              </AnimatePresence>
            </Box>
          </Box>
        </Container>
      </Box>

      {/* FAST-SCANNING EDITORIAL STORY BEATS (LIGHT SCROLLYTELLING) */}
      <Box id="story" component="section" sx={{ py: { xs: 6, md: 8.5 } }}>
        <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3 } }}>
          <Stack spacing={{ xs: 4, md: 5.5 }}>
            {/* Beat 01: Live AI / MCP Conversation Section (Lead Feature!) */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.42, ease: [0.2, 0, 0, 1] }}
            >
              <Box
                className="dual-cue-card"
                sx={{
                  p: { xs: 2.25, sm: 3.5 },
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 5fr) minmax(0, 7fr)' },
                  gap: { xs: 2.5, lg: 3.5 },
                  alignItems: 'center',
                }}
              >
                <Box>
                  <Typography
                    variant="caption"
                    className="tabular-nums"
                    sx={{ fontWeight: 800, letterSpacing: '0.1em', color: 'var(--brand-secondary)', fontSize: '0.7rem', mb: 1, display: 'block' }}
                  >
                    {t('storyCh1Eyebrow')}
                  </Typography>
                  <Typography
                    variant="h4"
                    sx={{
                      fontFamily: 'var(--font-display)',
                      fontWeight: 700,
                      fontSize: { xs: '1.35rem', sm: '1.7rem' },
                      lineHeight: 1.18,
                      letterSpacing: '-0.02em',
                      mb: 1.5,
                    }}
                  >
                    <AccentText
                      text={t('storyCh1Title')}
                      color="var(--brand-primary-text)"
                    />
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '0.94rem', mb: 2.25 }}>
                    {t('storyCh1Body')}
                  </Typography>
                  <Button
                    component={Link}
                    to="/ai"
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
                <AiAssistantDemoWidget compact />
              </Box>
            </motion.div>

            {storyBeats.map((beat, idx) => {
              const imageFirst = idx % 2 === 0;
              return (
                <motion.div
                  key={beat.num}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.42, ease: [0.2, 0, 0, 1] }}
                >
                  <Box
                    className="dual-cue-card"
                    sx={{
                      overflow: 'hidden',
                      display: 'grid',
                      gridTemplateColumns: { xs: '1fr', md: 'repeat(12, minmax(0, 1fr))' },
                      alignItems: 'stretch',
                    }}
                  >
                    {/* Story Copy */}
                    <Box
                      sx={{
                        gridColumn: { xs: 'span 1', md: 'span 6' },
                        order: { xs: 2, md: imageFirst ? 2 : 1 },
                        p: { xs: 2.5, sm: 3.5 },
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                      }}
                    >
                      <Typography
                        variant="caption"
                        className="tabular-nums"
                        sx={{ fontWeight: 800, letterSpacing: '0.1em', color: beat.accent, fontSize: '0.7rem', mb: 1 }}
                      >
                        {beat.eyebrow}
                      </Typography>
                      <Typography
                        variant="h4"
                        sx={{
                          fontFamily: 'var(--font-display)',
                          fontWeight: 700,
                          fontSize: { xs: '1.35rem', sm: '1.65rem' },
                          lineHeight: 1.18,
                          letterSpacing: '-0.02em',
                          mb: 1.5,
                        }}
                      >
                        <AccentText
                          text={beat.title}
                          color="var(--brand-primary-text)"
                        />
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '0.94rem' }}>
                        {beat.body}
                      </Typography>
                    </Box>

                    {/* Canonical Widescreen Scene */}
                    <Box
                      sx={{
                        gridColumn: { xs: 'span 1', md: 'span 6' },
                        order: { xs: 1, md: imageFirst ? 1 : 2 },
                        position: 'relative',
                        minHeight: { xs: 210, md: 290 },
                        backgroundColor: '#0c0e13',
                      }}
                    >
                      <Box
                        component="img"
                        src={beat.still}
                        alt={beat.caption}
                        loading="lazy"
                        sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                      <Box
                        sx={{
                          position: 'absolute',
                          left: 0,
                          right: 0,
                          bottom: 0,
                          px: 1.75,
                          py: 1,
                          background: 'linear-gradient(180deg, transparent 0%, rgba(10,12,16,0.88) 100%)',
                        }}
                      >
                        <Typography variant="caption" sx={{ color: '#f4f2ee', fontWeight: 600, fontSize: '0.72rem' }}>
                          {beat.caption}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                </motion.div>
              );
            })}
          </Stack>
        </Container>
      </Box>

      <LandingBentoSection />
      <LandingFooter />
    </Box>
  );
}
