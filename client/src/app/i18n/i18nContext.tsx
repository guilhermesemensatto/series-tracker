import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { UserShowStatus } from '../../lib/types/shows';

export type AppLanguage = 'pt-BR' | 'en';

const LANG_STORAGE_KEY = 'st_language';

const MESSAGES = {
  'pt-BR': {
    // Brand & Nav
    brandName: 'SeriesTracker',
    navLibrary: 'Minha Biblioteca',
    navExplore: 'Explorar',
    navStats: 'Estatísticas',
    navAi: 'Assistentes IA',
    navLogin: 'Entrar',
    navRegister: 'Criar conta',
    navAddTitle: 'Adicionar título',
    navProfile: 'Meu perfil',
    navLogout: 'Sair',

    // Theme & Language controls
    themeTitle: 'Aparência',
    themeModeLabel: 'Modo',
    themeDark: 'Escuro',
    themeLight: 'Claro',
    themeLanguageLabel: 'Idioma',
    themePaletteLabel: 'Paleta de Cores',
    paletteAtelier: 'Cinema Atelier',
    paletteAtelierDesc: 'Carvão quente, coral, teal e ouro',
    paletteAurora: 'Aurora Studio',
    paletteAuroraDesc: 'Ardósia ametista, violeta e ciano',
    langSwitchTooltip: 'Alterar idioma (PT-BR / EN)',

    // User Tracking Statuses
    statusAll: 'Todos',
    statusWatching: 'Assistindo',
    statusPlanToWatch: 'Quero Ver',
    statusCompleted: 'Concluído',
    statusPaused: 'Pausado',
    statusDropped: 'Dropado',

    // Media Types
    mediaAll: 'Todos',
    mediaTv: 'Séries',
    mediaMovie: 'Filmes',
    badgeSeries: 'Série',
    badgeMovie: 'Filme',

    // TMDB Show Statuses
    tmdbReturning: 'Em exibição',
    tmdbEnded: 'Finalizada',
    tmdbCanceled: 'Cancelada',
    tmdbReleased: 'Lançado',
    tmdbInProduction: 'Em produção',

    // Dashboard Header & KPIs
    dashboardTitle: 'Minha Biblioteca',
    dashboardSubtitle: 'Acompanhe séries e filmes, organize seu progresso e veja os próximos lançamentos.',
    kpiWatching: 'Assistindo agora',
    kpiWatchedEps: 'Episódios assistidos',
    kpiWatchTime: 'Tempo assistido',
    kpiCompleted: 'Concluídos',
    kpiStreak: 'Sequência atual',
    kpiStreakUnit: 'dias',

    // Progressive Filters & Sorting
    filterSearchPlaceholder: 'Filtrar títulos na biblioteca...',
    filterAdvanced: 'Filtros',
    filterSortLabel: 'Ordenar',
    sortFavoritesFirst: 'Favoritos primeiro',
    sortRecent: 'Adicionados recentemente',
    sortProgressDesc: 'Maior progresso',
    sortRatingDesc: 'Melhor avaliados',
    sortTitleAsc: 'Título (A–Z)',
    filterMediaType: 'Tipo de mídia',
    filterShowState: 'Situação da obra',
    filterGenres: 'Gêneros',
    filterFavoritesOnly: 'Somente favoritos',
    filterRatedOnly: 'Somente avaliados',
    filterCuration: 'Curadoria',
    filterClearAll: 'Limpar filtros',
    resultsShowing: 'Exibindo',
    resultsOf: 'de',
    resultsTitles: 'títulos',
    noFilterMatchesTitle: 'Nenhum título corresponde aos filtros',
    noFilterMatchesDesc: 'Tente remover algum filtro ativo ou buscar por outro termo.',

    // Empty Dashboard
    emptyLibraryTitle: 'Sua biblioteca ainda está vazia',
    emptyLibraryDesc: 'Adicione sua primeira série ou filme para acompanhar episódios, notas e estreias.',
    emptyLibraryCta: 'Buscar séries e filmes',

    // Poster Card
    upNextPrefix: 'Próximo:',
    moviePending: 'Não assistido',
    movieWatched: 'Assistido',
    allCaughtUp: 'Em dia',
    completedLabel: 'Concluído',
    episodesShort: 'eps',
    actionFavorite: 'Favoritar',
    actionUnfavorite: 'Remover dos favoritos',
    actionChangeStatus: 'Alterar status',
    actionRate: 'Avaliar título',
    actionClearRating: 'Limpar nota',
    actionRemove: 'Remover da biblioteca',
    toastAdded: 'Título adicionado à sua biblioteca!',
    toastAlreadyTracked: 'Você já acompanha este título.',
    toastAddError: 'Não foi possível adicionar o título.',
    toastRemoved: 'Título removido da biblioteca.',
    toastStatusUpdated: 'Status atualizado!',
    toastRatingUpdated: 'Avaliação salva!',
    toastFavoriteUpdated: 'Favoritos atualizados!',
    toastLoadError: 'Erro ao carregar sua biblioteca.',

    // Quick Add Modal
    addModalTitle: 'Adicionar série ou filme',
    addModalSubtitle: 'Busque no catálogo global TMDB para começar a acompanhar.',
    addModalPlaceholder: 'Digite o nome da série ou filme (ex.: Severance, Dune)...',
    addModalMinChars: 'Digite pelo menos 2 caracteres para buscar no TMDB.',
    addModalNoResults: 'Nenhum resultado encontrado para esta busca.',
    addModalAddBtn: 'Adicionar',
    addModalAddingBtn: 'Adicionando...',
    addModalAddedBadge: 'Na biblioteca',
    addModalUnknownYear: 'Ano desconhecido',

    // Right Sidebar
    sidebarUpcomingTitle: 'Próximos Lançamentos',
    sidebarThisWeek: 'Esta semana',
    sidebarLater: 'Em breve',
    sidebarNoUpcoming: 'Nenhum lançamento com data exata nos próximos dias.',
    sidebarReturningTitle: 'Confirmadas & Em Produção',
    sidebarReturningSub: 'Ativas aguardando data exata',
    sidebarAwaitingDate: 'Aguardando data',
    sidebarUpToDate: 'Em dia',
    sidebarExploreCta: 'Descobrir séries, recomendações e notícias',
    sidebarEndedTitle: 'Séries Finalizadas',
    sidebarNoEnded: 'Nenhuma série finalizada na sua biblioteca.',
    sidebarEndedOn: 'Finalizada em',
    sidebarShowAll: 'Ver todas',
    sidebarShowLess: 'Mostrar menos',
    relToday: 'Hoje',
    relTomorrow: 'Amanhã',
    relInDays: 'Em {n} dias',

    // Continue Watching (Up Next 1-Click)
    continueWatchingTitle: 'Continue Assistindo',
    continueWatchingSub: 'Próximos episódios já disponíveis — check-in em 1 clique',
    continueWatchingMark: 'Assistido',
    continueWatchingDoneToast: 'Episódio marcado como assistido!',

    // Explore Hub (/explore)
    exploreTitle: 'Explorar',
    exploreSubtitle: 'Recomendações calibradas pelo seu gosto, títulos em alta hoje e notícias das suas séries.',
    exploreTabAll: 'Visão Geral',
    exploreTabForYou: 'Você Deve Gostar',
    exploreTabTrending: 'Em Alta',
    exploreTabNews: 'Notícias',
    exploreForYouTitle: 'Você Deve Gostar',
    exploreForYouSub: 'Sugestões filtradas pelas suas séries favoritas, notas e gêneros dominantes.',
    exploreForYouReasonSimilar: 'Porque você curtiu',
    exploreForYouReasonGenre: 'Pelo seu gosto em',
    exploreForYouReasonAcclaimed: 'Destaque aclamado no catálogo',
    exploreTrendingTitle: 'Em Alta & Top Procurados',
    exploreTrendingDay: 'Hoje',
    exploreTrendingWeek: 'Esta Semana',
    exploreNewsTitle: 'Notícias & Renovações',
    exploreNewsSub: 'Manchetes recentes com prioridade para as séries da sua biblioteca e principais destaques de TV e cinema.',
    exploreNewsLibraryBadge: 'Suas séries',
    exploreNewsGeneralBadge: 'Destaques do momento',
    exploreNewsReadSource: 'Ler na fonte',
    exploreNewsAttribution: 'Manchetes agregadas via RSS público com link direto e atribuição integral aos veículos originais.',
    exploreNewsEmpty: 'Buscando notícias recentes em segundo plano. Volte em instantes!',
    exploreAddBtn: 'Adicionar',
    exploreAddedBadge: 'Na biblioteca',

    // ShowDetails
    backToLibrary: 'Voltar para Minha Biblioteca',
    showNotFound: 'Título não encontrado na sua biblioteca.',
    overallProgress: 'Progresso Geral',
    upNextLabel: 'Próximo Episódio',
    selectedEpisodeLabel: 'Episódio Selecionado',
    markAsWatched: 'Marcar como assistido',
    unmarkAsWatched: 'Desmarcar assistido',
    markMovieWatched: 'Marcar filme como assistido',
    unmarkMovieWatched: 'Desmarcar filme assistido',
    premieresOn: 'Estreia em',
    tbaLabel: 'A definir',
    seasonLabel: 'Temporada',
    specialsLabel: 'Especiais',
    markSeasonWatched: 'Marcar temporada como assistida',
    seasonCompleted: 'Temporada concluída',
    unreleasedLabel: 'Não lançado',
    comingSoonLabel: 'Em breve',
    noOverviewEpisode: 'Sem sinopse disponível para este episódio.',
    noOverviewShow: 'Sem sinopse disponível para este título.',
    myTrackingTitle: 'Meu Acompanhamento',
    yourStatusLabel: 'Seu Status',
    yourRatingLabel: 'Sua Avaliação',
    notRatedYet: 'Ainda não avaliado',
    showInfoTitle: 'Ficha Técnica',
    networksLabel: 'Emissoras / Estúdios',
    genresLabel: 'Gêneros',
    firstAirLabel: 'Estreia',
    runtimeLabel: 'Duração média',
    timeWatchedLabel: 'Tempo acumulado',
    episodesCountLabel: 'Episódios',
    unknownLabel: 'Desconhecido',
    toastSeasonMarked: 'Temporada marcada como assistida!',
    toastSeasonAlreadyDone: 'Todos os episódios lançados desta temporada já foram assistidos.',
    toastSyncError: 'Não foi possível sincronizar o progresso.',
    movieStatusCardDesc: 'Acompanhe o check-in, status e avaliação deste filme.',

    // Retroactive Watch Dates
    watchDateNow: 'Hoje (agora)',
    watchDateNowDesc: 'Registra no dia de hoje e conta na sequência',
    watchDateAirDate: 'Na data de lançamento',
    watchDateAirDateDesc: 'Usa a data original em que cada episódio foi ao ar',
    watchDateCustom: 'Escolher data personalizada',
    watchDateCustomDesc: 'Define uma data específica no calendário',
    watchDateUnknownPast: 'Já assisti (fora da timeline)',
    watchDateUnknownPastDesc: 'Conta nos totais e horas, sem gerar pico no gráfico diário',
    watchDateAdjustSeason: 'Ajustar datas',
    watchDateAdjustShow: 'Ajustar datas de visualização da série',
    watchDateAdjustEpisode: 'Alterar data',
    watchDateWatchedOn: 'Assistido em',
    watchDateOffTimeline: 'Fora da timeline',
    watchDateConfirm: 'Aplicar data',
    toastDatesUpdated: 'Datas de visualização atualizadas!',

    // Episode Insights (Raio-X)
    insightsBtn: 'Raio-X do episódio',
    insightsMovieBtn: 'Raio-X do filme',
    insightsTitle: 'Raio-X do Episódio',
    insightsMovieTitle: 'Raio-X do Filme',
    insightsLayoutDrawer: 'Painel lateral',
    insightsLayoutModal: 'Modal central',
    insightsLoading: 'Buscando detalhes no TMDB, Wikipédia e IMDb...',
    insightsError: 'Não foi possível carregar os detalhes estendidos deste episódio.',
    insightsPlotHeading: 'O que aconteceu (Enredo Completo)',
    insightsTeaserHeading: 'Sinopse Oficial',
    insightsSpoilerWarning: 'Este resumo detalhado contém spoilers do episódio.',
    insightsRevealPlot: 'Revelar enredo completo',
    insightsNoDetailedPlot: 'Ainda não encontramos um resumo estendido na Wikipédia/TVMaze para este episódio.',
    insightsDirectors: 'Direção',
    insightsWriters: 'Roteiro',
    insightsGuestStars: 'Participações Especiais',
    insightsCast: 'Elenco Principal',
    insightsGallery: 'Galeria de Cenas',
    insightsVideos: 'Vídeos & Bastidores',
    insightsOpenImdb: 'Abrir no IMDb',
    insightsOpenWiki: 'Abrir na Wikipédia',
    insightsImdbHint: 'Configure OmdbSettings:ApiKey para exibir a nota IMDb ao vivo',
    insightsVotes: 'votos',

    // 3-Level Social Notes
    notesShowTitle: 'Anotações & Comunidade da Obra',
    notesSeasonTitle: 'Anotações da Temporada',
    notesEpisodeTitle: 'Anotações do Episódio',
    notesFilterAll: 'Todas',
    notesFilterMine: 'Minhas',
    notesFilterCommunity: 'Comunidade',
    notesPlaceholderShow: 'Escreva sua análise, impressões ou lembretes sobre esta série/filme...',
    notesPlaceholderSeason: 'O que achou desta temporada? Arcos marcantes, pontos altos...',
    notesPlaceholderEpisode: 'Anote o que teve de relevante neste episódio para lembrar ou debater...',
    notesVisibilityPublic: 'Pública (Comunidade)',
    notesVisibilityPrivate: 'Privada (Só eu)',
    notesContainsSpoilers: 'Contém spoilers',
    notesSubmit: 'Publicar anotação',
    notesUpdate: 'Salvar alteração',
    notesYouBadge: 'Você',
    notesSpoilerBadge: 'Spoiler',
    notesSpoilerHidden: 'Anotação marcada com spoiler.',
    notesSpoilerReveal: 'Revelar anotação',
    notesEmptyAll: 'Nenhuma anotação ainda. Seja o primeiro a registrar suas impressões!',
    notesEmptyMine: 'Você ainda não escreveu nenhuma anotação aqui.',
    notesEmptyCommunity: 'Nenhuma anotação pública da comunidade ainda.',
    toastNoteSaved: 'Anotação salva!',
    toastNoteDeleted: 'Anotação removida.',

    // Anonymous Handle & Email Verification
    registerHandleLabel: 'Apelido anônimo na comunidade (@handle)',
    registerHandleHelper: 'Gerado automaticamente para proteger seu e-mail. Você pode personalizar agora ou depois.',
    registerHandleRoll: 'Gerar outro',
    verifyPendingTitle: 'Conta criada! Confirme seu e-mail',
    verifyPendingDesc: 'Enviamos um link de confirmação para o seu e-mail. Na comunidade, suas anotações públicas aparecerão apenas com seu apelido anônimo:',
    verifyDevBannerTitle: 'Ambiente de desenvolvimento (provedor Dev)',
    verifyDevBannerDesc: 'Nenhum provedor SMTP/Resend está configurado localmente. Use o botão abaixo para testar a confirmação agora:',
    verifyDevConfirmBtn: 'Confirmar e-mail agora (Dev)',
    verifyResendBtn: 'Reenviar e-mail de confirmação',
    verifyResentToast: 'Se o e-mail existir, um novo link de confirmação foi enviado!',
    verifyGoLoginBtn: 'Ir para Entrar',
    verifyChecking: 'Validando seu link de confirmação...',
    verifySuccessTitle: 'E-mail confirmado com sucesso!',
    verifySuccessDesc: 'Sua conta está verificada e pronta para participar da comunidade com seu apelido anônimo.',
    verifyErrorTitle: 'Link inválido ou expirado',
    verifyErrorDesc: 'Não conseguimos confirmar seu e-mail com este link. Solicite um novo envio.',
    profileHandleLabel: 'Apelido anônimo (@handle)',
    profileEmailVerified: 'E-mail verificado',
    profileEmailUnverified: 'E-mail pendente de verificação',
    statsExcludedNotice: 'episódios marcados como "fora da timeline" não entram no gráfico diário, mas contam nos totais acima.',

    // Statistics & History (/stats)
    statsTitle: 'Estatísticas & Histórico',
    statsSubtitle: 'Visualize seu ritmo de maratonas, distribuição de gêneros, notas e atividades recentes.',
    statsAvgRating: 'Nota média',
    statsRatedTitles: 'títulos avaliados',
    statsBestStreak: 'Recorde',
    statsPeriodLabel: 'Período',
    period30d: '30 dias',
    period90d: '90 dias',
    period1y: '1 ano',
    periodAll: 'Tudo',
    chartEpisodesTitle: 'Episódios por Dia',
    chartEpisodesSub: 'Frequência diária de check-ins registrados',
    chartMinutesTitle: 'Tempo Assistido por Dia (min)',
    chartMinutesSub: 'Volume diário em minutos acumulados',
    chartStatusTitle: 'Biblioteca por Status',
    chartStatusSub: 'Distribuição atual dos seus títulos',
    chartGenresTitle: 'Top Gêneros',
    chartGenresSub: 'Gêneros mais presentes na sua coleção',
    chartRatingsTitle: 'Distribuição de Notas',
    chartRatingsSub: 'Suas avaliações de 1 a 5 estrelas',
    chartNoActivity: 'Registre episódios assistidos para visualizar a linha do tempo.',
    chartNoRatings: 'Avalie seus títulos com estrelas para ver sua distribuição de notas.',
    historyTitle: 'Histórico Recente',
    historySubtitle: 'Últimos episódios e filmes marcados como assistidos',
    historyEmpty: 'Nenhum episódio registrado no histórico ainda.',
    tooltipEpisodes: 'episódios',
    tooltipMinutes: 'min',
    tooltipTitles: 'títulos',

    // Profile
    profileLoading: 'Carregando perfil...',
    profileNotFound: 'Perfil não encontrado.',
    profileMemberSince: 'Colecionador SeriesTracker',
    profileStatsTitles: 'Títulos na biblioteca',
    profileOpenStats: 'Ver estatísticas completas',
    profileTabAbout: 'Sobre',
    profileTabPhotos: 'Fotos',
    profileAboutTitle: 'Sobre',
    profileEditBtn: 'Editar perfil',
    profileCancelBtn: 'Cancelar',
    profileSaveBtn: 'Salvar alterações',
    profileNoBio: 'Nenhuma biografia adicionada ainda. Conte um pouco sobre seus gêneros e séries favoritas!',
    profilePhotosTitle: 'Fotos do Perfil',
    profileAddPhoto: 'Adicionar foto',
    profileNoPhotos: 'Nenhuma foto adicionada ainda.',
    profileDisplayName: 'Nome de exibição',
    profileBioLabel: 'Biografia',

    // HomePage
    homeNavStory: 'A História',
    homeNavShowcase: 'Na Prática',
    homeNavFeatures: 'Recursos',
    homeNavThemes: 'Visual',
    homeBadge: 'SÉRIES & FILMES · CONTROLE SEM RUÍDO MENTAL',
    homeHeroTitle1: 'Acompanhe todas as suas séries',
    homeHeroTitle2: 'sem perder o fio da história.',
    homeHeroSubtitle: 'Reúna o que está assistindo e o que já finalizou, acompanhe datas de próximos episódios e finais de temporada de relance, e relembre qualquer episódio marcante em segundos.',
    homeHeroScrollHint: 'Role para acompanhar a história',
    homeCtaPrimary: 'Começar gratuitamente',
    homeCtaSecondary: 'Já tenho conta',
    homeCtaDashboard: 'Abrir minha biblioteca',
    homeFeaturesHeading: 'Feito para quem leva séries e cinema a sério',
    homeFeaturesSub: 'Design cinematográfico sem poluição, calibrado para leitura confortável em qualquer monitor.',
    homeFeat1Title: 'Tracking por Episódio & Filme',
    homeFeat1Desc: 'Marque episódios individuais, temporadas inteiras, organize entre 5 status e dê notas de 1 a 5 estrelas.',
    homeFeat2Title: 'Busca Global TMDB',
    homeFeat2Desc: 'Encontre qualquer série ou filme em segundos com capas em alta definição, metadados e temporadas sincronizadas.',
    homeFeat3Title: 'Agenda & Estatísticas Interativas',
    homeFeat3Desc: 'Veja exatamente o que estreia nesta semana e explore seus gráficos de horas assistidas, gêneros e sequências.',
    homeFinalTitle: 'Pronto para tirar suas séries da cabeça e colocar no controle?',
    homeFinalSub: 'Crie sua conta gratuita em segundos — um @handle anônimo é gerado automaticamente e sua biblioteca fica sincronizada em nuvem.',
    homeFinalCta: 'Criar conta gratuita',
    homeFooter: 'SeriesTracker',
    homeTmdbNotice: 'Este produto utiliza a API do TMDB, mas não é endossado ou certificado pelo TMDB.',
    homeTrendingBadge: 'Em alta',
    authBackdropLabel: 'Em destaque agora',
    authPasswordShow: 'Mostrar senha',
    authPasswordHide: 'Ocultar senha',
    authHandlePreviewLabel: 'Sua identidade pública na comunidade',
    authSwitchLogin: 'Entrar',
    authSwitchRegister: 'Criar conta',

    // Scrollytelling Chapters
    storyCh1Eyebrow: 'CAPÍTULO 01 · O RUÍDO MENTAL',
    storyCh1Title: 'Cinco séries abertas. Zero certeza de quando sai o próximo episódio.',
    storyCh1Body: 'Alternar entre vários streamings transforma lazer em ansiedade silenciosa: que dia sai o próximo capítulo? Essa temporada já terminou? O SeriesTracker reúne tudo em um radar limpo de lançamentos e séries finalizadas.',
    storyCh1Pain1: 'Quando sai o Ep. 9 de Severance?',
    storyCh1Pain2: 'The Boys já encerrou a temporada?',
    storyCh1Pain3: 'Em qual episódio de Dark eu parei?',
    storyCh1Caption: 'Severance · O alívio de enxergar sua semana de relance',

    storyCh2Eyebrow: 'CAPÍTULO 02 · O RAIO-X DO EPISÓDIO',
    storyCh2Title: 'Meses depois, uma frase de sinopse não lembra por que Ozymandias marcou história.',
    storyCh2Body: 'Quando uma temporada volta após meses de pausa, você não precisa caçar wikis e arriscar spoilers. O Raio-X sob demanda junta galeria de cenas do TMDB, notas IMDb/TMDB e o enredo completo da Wikipédia atrás de um escudo anti-spoiler.',
    storyCh2Caption: 'Breaking Bad · S05E14 "Ozymandias" — troque os frames e clique no escudo',
    storyOzyTeaser: 'Todos lidam com circunstâncias radicalmente alteradas.',
    storyOzyPlot: 'No deserto de To’hajiilee, o cerco de Hank desmorona diante da gangue de Jack. Walt implora pela vida do cunhado oferecendo toda a sua fortuna enterrada, mas testemunha a execução de Hank e a captura de Jesse — o ponto sem retorno que estilhaça sua família e força sua fuga de Albuquerque.',

    storyCh3Eyebrow: 'CAPÍTULO 03 · HISTÓRICO FIEL',
    storyCh3Title: 'Você maratonou Better Call Saul em 2022 — não 63 episódios hoje.',
    storyCh3Body: 'Ao marcar temporadas antigas, escolha entre 4 modos de data: Agora, Data de lançamento original, Personalizada ou Fora da linha do tempo. Suas horas assistidas somam certinho sem gerar picos falsos nas estatísticas.',
    storyCh3Caption: 'Better Call Saul · Clique nos 4 modos de data abaixo',
    storyDateSimTimelineImpact: 'Impacto no gráfico diário',
    storyDateSimClean: 'Timeline fiel · zero pico artificial',
    storyDateSimToday: 'Registra hoje e soma na sequência atual',
    storyDateSimAir: 'Distribui nas datas originais (2015–2022)',
    storyDateSimCustom: 'Aloca na data exata escolhida no calendário',

    storyCh4Eyebrow: 'CAPÍTULO 04 · ANOTAÇÕES & COMUNIDADE',
    storyCh4Title: 'Organize teorias antes da estreia — no privado ou em comunidade anônima.',
    storyCh4Body: 'Salve lembretes e análises por Série, Temporada ou Episódio. Cada conta recebe um @handle anônimo automático e anotações com spoiler ficam borradas até você decidir revelar.',
    storyCh4Caption: 'The Boys · Clique no cartão para revelar o spoiler e curtir',
    storySampleNoteText: 'Aquele paralelo no plano final da temporada muda completamente como a gente enxerga o piloto — vale rever a cena do corredor antes da próxima estreia!',
    storySampleNoteScope: 'Nota da Temporada 4 · Pública',

    // Bento Grid & Interactive Playground
    homeBentoHeading: 'Construído com cuidado em cada detalhe',
    homeBentoSub: 'Superfícies, interações e infraestrutura pensados para uso diário real — em qualquer tela.',
    homeBentoThemeTitle: '2 Paletas Dual-Cue × Dark & Light',
    homeBentoThemeDesc: 'Alterne ao vivo entre Cinema Atelier e Aurora Studio, calibrados para monitores VA/TN gamers e IPS.',
    homeBentoI18nTitle: 'Bilíngue instantâneo (PT-BR / EN)',
    homeBentoI18nDesc: 'Interface, contagens regressivas, gêneros e resumos da Wikipédia adaptados ao idioma escolhido.',
    homeBentoStatsTitle: 'Analytics com Apache ECharts',
    homeBentoStatsDesc: 'Small Multiples interativos com zoom temporal, top gêneros, notas e números tabulares.',
    homeBentoCloudTitle: 'Produção real na AWS & Neon',
    homeBentoCloudDesc: 'React 19 no S3 + CloudFront HTTPS, API .NET 10 em Docker ARM64 e PostgreSQL Serverless com cookies first-party.',
    homePlayBadge: 'DEMO INTERATIVA AO VIVO · CLIQUE SEM LOGIN',
    homePlayTabRadar: 'Biblioteca & Radar',
    homePlayTabXray: 'Raio-X (Ozymandias)',
    homePlayTabHistory: 'Datas & Notas',

    // Variant Evaluation Dock (A/B/n Preview)
    homeVariantLabel: 'Landing',
    homeVariantA: 'A · Sticky Split',
    homeVariantB: 'B · Cinema Full',
    homeVariantC: 'C · Playground',
    homeVariantRandom: 'Aleatório',
    homeVariantRandomOn: 'Modo A/B/n ativo (sorteia a cada visita)',
    homeVariantRandomOff: 'Ativar sorteio A/B/n a cada visita',
    homeVariantHide: 'Ocultar barra de teste',

    // Auth & Errors
    loginTitle: 'Bem-vindo de volta',
    loginSubtitle: 'Entre para continuar acompanhando suas séries e filmes.',
    loginEmail: 'E-mail',
    loginPassword: 'Senha',
    loginSubmit: 'Entrar',
    loginNoAccount: 'Ainda não tem uma conta?',
    loginCreateLink: 'Criar conta',
    registerTitle: 'Criar sua conta',
    registerSubtitle: 'Comece a organizar sua biblioteca pessoal gratuitamente.',
    registerName: 'Nome de exibição',
    registerSubmit: 'Criar conta',
    registerHasAccount: 'Já possui uma conta?',
    registerSignInLink: 'Entrar',
    notFoundTitle: 'Página não encontrada',
    notFoundDesc: 'O título ou endereço que você tentou acessar não existe ou foi movido.',
    serverErrorTitle: 'Algo deu errado no servidor',
    serverErrorDesc: 'Ocorreu um erro inesperado ao processar sua solicitação.',
    returnDashboard: 'Voltar para Minha Biblioteca',

    // AI Assistants & MCP
    aiPageTitle: 'SeriesTracker no seu assistente de IA',
    aiPageSubtitle:
      'Conecte Claude, ChatGPT, Mistral Vibe ou Antigravity usando um único endereço MCP. Consulte sua lista, adicione séries e marque episódios assistidos conversando normalmente.',
    aiConnectorUrlLabel: 'Endereço do conector MCP (Streamable HTTP)',
    aiCopyUrl: 'Copiar endereço',
    aiCopiedBtn: 'Copiado',
    aiCopied: 'Copiado para a área de transferência!',
    aiCopyFailed: 'Não foi possível copiar.',
    aiCopyConfig: 'Copiar JSON',
    aiCopyToken: 'Copiar token',
    aiExamplesTitle: 'Exemplos de prompts (clique para copiar):',
    aiExample1: 'O que devo assistir hoje à noite?',
    aiExample2: 'Onde eu parei em The Bear?',
    aiExample3: 'Terminei o episódio 4, marca como assistido',
    aiExample4: 'Adiciona Severance e marca a 1ª temporada como assistida',
    aiExample5: 'Quais episódios saem essa semana?',
    aiHowToConnect: 'Como conectar no seu assistente',
    aiGuideAntigravityIntro:
      'No Antigravity, abra Configurações (...) → MCP Servers → Manage MCP Servers → View raw config (mcp_config.json) e adicione o servidor abaixo. Ele suporta OAuth 2.1 automático ou Token Pessoal:',
    aiGuideAntigravityPatHint:
      'Dica para testes locais: gere um Token Pessoal abaixo para conectar em localhost sem precisar de HTTPS público.',
    aiGuideClaudeStep1: 'No Claude (web/app), vá em Customize → Connectors → + Add → Add custom connector.',
    aiGuideClaudeStep2: 'Cole o endereço do conector:',
    aiGuideClaudeStep3: 'Faça login na sua conta do SeriesTracker e clique em Autorizar acesso.',
    aiGuideChatGptStep1: 'No ChatGPT (web), abra Plugins / Connectors e clique em Add custom MCP server.',
    aiGuideChatGptStep2: 'Nome: SeriesTracker · Conexão: OAuth · Endereço:',
    aiGuideChatGptStep3: 'Confirme e faça login na sua conta do SeriesTracker para autorizar.',
    aiGuideVibeStep1: 'No Mistral Vibe (chat.mistral.ai), abra Connectors → + Add Connector → Custom MCP Connector.',
    aiGuideVibeStep2: 'Nome: SeriesTracker · Endereço:',
    aiGuideVibeStep3: 'Clique em Connect e autorize sua conta do SeriesTracker.',
    aiCapReadTitle: 'Pode consultar',
    aiCapRead1: 'Sua biblioteca, progresso e próximo episódio',
    aiCapRead2: 'Episódios saindo essa semana e séries renovadas',
    aiCapRead3: 'Estatísticas, histórico, notas, em alta e recomendações',
    aiCapRead4: 'Busca no catálogo TMDB de séries e filmes',
    aiCapWriteTitle: 'Altera quando você pedir',
    aiCapWrite1: 'Adicionar séries ou filmes na sua biblioteca',
    aiCapWrite2: 'Marcar episódio, temporada inteira ou até o episódio X',
    aiCapWrite3: 'Alterar status, dar nota (estrelas) ou favoritar',
    aiCapWrite4: 'Salvar novas notas em séries, temporadas ou episódios',
    aiCapNeverTitle: 'Nunca pode fazer',
    aiCapNever1: 'Apagar séries, filmes ou histórico da sua conta',
    aiCapNever2: 'Ver seu endereço de e-mail ou credenciais',
    aiCapNever3: 'Acessar seus seguidores, fotos ou excluir sua conta',
    aiConnectedTitle: 'Assistentes conectados (OAuth 2.1)',
    aiConnectedSubtitle: 'Revogue o acesso de qualquer assistente instantaneamente quando quiser.',
    aiConnectedEmpty: 'Nenhum assistente conectado via OAuth ainda.',
    aiConnectedAt: 'Conectado em',
    aiLastUsed: 'Último uso',
    aiDisconnect: 'Desconectar',
    aiGrantRevoked: 'Assistente desconectado com sucesso.',
    aiTokensTitle: 'Tokens pessoais MCP (IDEs & Testes Locais)',
    aiTokensSubtitle:
      'Alternativa direta via header Authorization: Bearer para Antigravity, Cursor, VS Code ou MCP Inspector.',
    aiTokenNameLabel: 'Nome do token',
    aiTokenNamePlaceholder: 'Ex.: Antigravity PC',
    aiTokenScopeLabel: 'Permissão',
    aiScopeReadWrite: 'Leitura e escrita',
    aiScopeReadOnly: 'Somente leitura',
    aiCreateTokenBtn: 'Gerar token',
    aiTokenCreated: 'Token pessoal gerado!',
    aiTokenRevoked: 'Token revogado com sucesso.',
    aiTokenCreatedOnceWarning: 'Copie seu token agora — por segurança ele não será exibido novamente:',
    aiTokensEmpty: 'Nenhum token pessoal ativo.',
    aiCreatedAt: 'Criado em',
    aiRevokeToken: 'Revogar token',
    aiActionError: 'Não foi possível concluir a ação.',

    // OAuth Consent Screen
    aiOAuthValidating: 'Validando solicitação de acesso...',
    aiOAuthInvalidRequest: 'Solicitação OAuth inválida ou expirada.',
    aiOAuthBackToAi: 'Voltar para Assistentes IA',
    aiOAuthTitle: '{client} quer acessar seu SeriesTracker',
    aiOAuthSubtitle: 'Revise as permissões solicitadas antes de conectar este assistente de IA à sua conta.',
    aiOAuthSignedInAs: 'Conectado como',
    aiOAuthCanDo: 'Este assistente poderá:',
    aiOAuthPermRead: 'Consultar sua biblioteca, progresso, próximos lançamentos, estatísticas, recomendações e notas.',
    aiOAuthPermWrite: 'Adicionar títulos, marcar episódios/temporadas assistidos, atualizar status/notas e favoritar quando você pedir.',
    aiOAuthNeverDo: 'Este assistente NUNCA poderá:',
    aiOAuthNeverDelete: 'Remover títulos da sua biblioteca ou excluir sua conta.',
    aiOAuthNeverPrivate: 'Ver seu e-mail, senha, seguidores ou fotos privadas.',
    aiOAuthDeny: 'Cancelar',
    aiOAuthApprove: 'Autorizar acesso',
    aiOAuthAuthorizing: 'Autorizando...',
    aiOAuthApproveError: 'Não foi possível concluir a autorização.',
    aiOAuthRevokeHint: 'Você pode desconectar este assistente a qualquer momento em Assistentes IA.',
  },
  en: {
    // Brand & Nav
    brandName: 'SeriesTracker',
    navLibrary: 'My Library',
    navExplore: 'Explore',
    navStats: 'Statistics',
    navAi: 'AI Assistants',
    navLogin: 'Sign In',
    navRegister: 'Sign Up',
    navAddTitle: 'Add Title',
    navProfile: 'My Profile',
    navLogout: 'Sign Out',

    // Theme & Language controls
    themeTitle: 'Appearance',
    themeModeLabel: 'Mode',
    themeDark: 'Dark',
    themeLight: 'Light',
    themeLanguageLabel: 'Language',
    themePaletteLabel: 'Color Palette',
    paletteAtelier: 'Cinema Atelier',
    paletteAtelierDesc: 'Warm obsidian, coral, teal & gold',
    paletteAurora: 'Aurora Studio',
    paletteAuroraDesc: 'Amethyst slate, violet & cyan',
    langSwitchTooltip: 'Switch language (PT-BR / EN)',

    // User Tracking Statuses
    statusAll: 'All',
    statusWatching: 'Watching',
    statusPlanToWatch: 'Plan to Watch',
    statusCompleted: 'Completed',
    statusPaused: 'Paused',
    statusDropped: 'Dropped',

    // Media Types
    mediaAll: 'All',
    mediaTv: 'TV Series',
    mediaMovie: 'Movies',
    badgeSeries: 'Series',
    badgeMovie: 'Movie',

    // TMDB Show Statuses
    tmdbReturning: 'Returning',
    tmdbEnded: 'Ended',
    tmdbCanceled: 'Canceled',
    tmdbReleased: 'Released',
    tmdbInProduction: 'In Production',

    // Dashboard Header & KPIs
    dashboardTitle: 'My Library',
    dashboardSubtitle: 'Track TV series and movies, organize your progress, and follow upcoming air dates.',
    kpiWatching: 'Watching now',
    kpiWatchedEps: 'Episodes watched',
    kpiWatchTime: 'Watch time',
    kpiCompleted: 'Completed',
    kpiStreak: 'Current streak',
    kpiStreakUnit: 'days',

    // Progressive Filters & Sorting
    filterSearchPlaceholder: 'Filter titles in your library...',
    filterAdvanced: 'Filters',
    filterSortLabel: 'Sort',
    sortFavoritesFirst: 'Favorites first',
    sortRecent: 'Recently added',
    sortProgressDesc: 'Highest progress',
    sortRatingDesc: 'Highest rated',
    sortTitleAsc: 'Title (A–Z)',
    filterMediaType: 'Media type',
    filterShowState: 'Release status',
    filterGenres: 'Genres',
    filterFavoritesOnly: 'Favorites only',
    filterRatedOnly: 'Rated only',
    filterCuration: 'Curation',
    filterClearAll: 'Clear filters',
    resultsShowing: 'Showing',
    resultsOf: 'of',
    resultsTitles: 'titles',
    noFilterMatchesTitle: 'No titles match your filters',
    noFilterMatchesDesc: 'Try removing an active filter or searching a different keyword.',

    // Empty Dashboard
    emptyLibraryTitle: 'Your library is empty',
    emptyLibraryDesc: 'Add your first TV show or movie to track episodes, ratings, and upcoming releases.',
    emptyLibraryCta: 'Search TV shows & movies',

    // Poster Card
    upNextPrefix: 'Up next:',
    moviePending: 'Unwatched',
    movieWatched: 'Watched',
    allCaughtUp: 'Up to date',
    completedLabel: 'Completed',
    episodesShort: 'eps',
    actionFavorite: 'Add to favorites',
    actionUnfavorite: 'Remove favorite',
    actionChangeStatus: 'Change status',
    actionRate: 'Rate title',
    actionClearRating: 'Clear rating',
    actionRemove: 'Remove from library',
    toastAdded: 'Title added to your library!',
    toastAlreadyTracked: 'You are already tracking this title.',
    toastAddError: 'Could not add title.',
    toastRemoved: 'Title removed from your library.',
    toastStatusUpdated: 'Status updated!',
    toastRatingUpdated: 'Rating saved!',
    toastFavoriteUpdated: 'Favorites updated!',
    toastLoadError: 'Failed to load your library.',

    // Quick Add Modal
    addModalTitle: 'Add TV Series or Movie',
    addModalSubtitle: 'Search the TMDB global catalog to start tracking.',
    addModalPlaceholder: 'Type a series or movie title (e.g. Severance, Dune)...',
    addModalMinChars: 'Type at least 2 characters to search TMDB.',
    addModalNoResults: 'No titles found for this search.',
    addModalAddBtn: 'Add',
    addModalAddingBtn: 'Adding...',
    addModalAddedBadge: 'In library',
    addModalUnknownYear: 'Unknown year',

    // Right Sidebar
    sidebarUpcomingTitle: 'Upcoming Releases',
    sidebarThisWeek: 'This week',
    sidebarLater: 'Coming up',
    sidebarNoUpcoming: 'No exact upcoming dates scheduled for your active titles yet.',
    sidebarReturningTitle: 'Confirmed & In Production',
    sidebarReturningSub: 'Active series awaiting exact premiere date',
    sidebarAwaitingDate: 'Awaiting date',
    sidebarUpToDate: 'Caught up',
    sidebarExploreCta: 'Discover recommendations, trending & news',
    sidebarEndedTitle: 'Ended Series',
    sidebarNoEnded: 'No ended series in your library yet.',
    sidebarEndedOn: 'Ended',
    sidebarShowAll: 'Show all',
    sidebarShowLess: 'Show less',
    relToday: 'Today',
    relTomorrow: 'Tomorrow',
    relInDays: 'In {n} days',

    // Continue Watching (Up Next 1-Click)
    continueWatchingTitle: 'Continue Watching',
    continueWatchingSub: 'Next aired episodes ready — 1-click check-in',
    continueWatchingMark: 'Watched',
    continueWatchingDoneToast: 'Episode marked as watched!',

    // Explore Hub (/explore)
    exploreTitle: 'Explore',
    exploreSubtitle: 'Personalized picks tailored to your taste, today’s trending titles, and renewal news for your shows.',
    exploreTabAll: 'Overview',
    exploreTabForYou: 'For You',
    exploreTabTrending: 'Trending',
    exploreTabNews: 'News',
    exploreForYouTitle: 'Picked For You',
    exploreForYouSub: 'Curated from your favorites, highest ratings, and top genres.',
    exploreForYouReasonSimilar: 'Because you enjoyed',
    exploreForYouReasonGenre: 'Matches your taste in',
    exploreForYouReasonAcclaimed: 'Critically acclaimed pick',
    exploreTrendingTitle: 'Trending & Most Searched',
    exploreTrendingDay: 'Today',
    exploreTrendingWeek: 'This Week',
    exploreNewsTitle: 'News & Renewals',
    exploreNewsSub: 'Latest headlines prioritizing shows in your library plus top TV & cinema buzz.',
    exploreNewsLibraryBadge: 'Your shows',
    exploreNewsGeneralBadge: 'Top buzz',
    exploreNewsReadSource: 'Read at source',
    exploreNewsAttribution: 'Headlines aggregated via public RSS feeds with full attribution and direct links to original publishers.',
    exploreNewsEmpty: 'Gathering fresh headlines in the background. Check back shortly!',
    exploreAddBtn: 'Add',
    exploreAddedBadge: 'In library',

    // ShowDetails
    backToLibrary: 'Back to My Library',
    showNotFound: 'Title not found in your library.',
    overallProgress: 'Overall Progress',
    upNextLabel: 'Up Next',
    selectedEpisodeLabel: 'Selected Episode',
    markAsWatched: 'Mark as Watched',
    unmarkAsWatched: 'Unmark Watched',
    markMovieWatched: 'Mark Movie as Watched',
    unmarkMovieWatched: 'Unmark Movie Watched',
    premieresOn: 'Premieres on',
    tbaLabel: 'TBA',
    seasonLabel: 'Season',
    specialsLabel: 'Specials',
    markSeasonWatched: 'Mark Season as Watched',
    seasonCompleted: 'Season Completed',
    unreleasedLabel: 'Unreleased',
    comingSoonLabel: 'Coming Soon',
    noOverviewEpisode: 'No overview available for this episode.',
    noOverviewShow: 'No overview available for this title.',
    myTrackingTitle: 'My Tracking',
    yourStatusLabel: 'Your Status',
    yourRatingLabel: 'Your Rating',
    notRatedYet: 'Not rated yet',
    showInfoTitle: 'Title Info',
    networksLabel: 'Networks / Studios',
    genresLabel: 'Genres',
    firstAirLabel: 'Release Date',
    runtimeLabel: 'Avg Runtime',
    timeWatchedLabel: 'Time Watched',
    episodesCountLabel: 'Episodes',
    unknownLabel: 'Unknown',
    toastSeasonMarked: 'Season marked as watched!',
    toastSeasonAlreadyDone: 'All aired episodes in this season are already watched.',
    toastSyncError: 'Failed to sync watch progress.',
    movieStatusCardDesc: 'Manage watch check-in, tracking status, and your star rating for this film.',

    // Retroactive Watch Dates
    watchDateNow: 'Today (now)',
    watchDateNowDesc: 'Logs on today and counts toward your streak',
    watchDateAirDate: 'On original air date',
    watchDateAirDateDesc: 'Uses each episode original broadcast date',
    watchDateCustom: 'Pick a custom date',
    watchDateCustomDesc: 'Log on a specific date from the calendar',
    watchDateUnknownPast: 'Watched in past (off timeline)',
    watchDateUnknownPastDesc: 'Counts in totals & hours without spiking daily charts',
    watchDateAdjustSeason: 'Adjust dates',
    watchDateAdjustShow: 'Adjust watch dates for this series',
    watchDateAdjustEpisode: 'Change date',
    watchDateWatchedOn: 'Watched on',
    watchDateOffTimeline: 'Off timeline',
    watchDateConfirm: 'Apply date',
    toastDatesUpdated: 'Watch dates updated!',

    // Episode Insights (Deep-Dive)
    insightsBtn: 'Episode X-Ray',
    insightsMovieBtn: 'Movie X-Ray',
    insightsTitle: 'Episode X-Ray',
    insightsMovieTitle: 'Movie X-Ray',
    insightsLayoutDrawer: 'Side drawer',
    insightsLayoutModal: 'Centered modal',
    insightsLoading: 'Fetching details from TMDB, Wikipedia, and IMDb...',
    insightsError: 'Could not load extended insights for this episode.',
    insightsPlotHeading: 'What Happened (Full Plot Recap)',
    insightsTeaserHeading: 'Official Synopsis',
    insightsSpoilerWarning: 'This detailed recap contains episode spoilers.',
    insightsRevealPlot: 'Reveal full recap',
    insightsNoDetailedPlot: 'No extended Wikipedia/TVMaze plot recap found for this episode yet.',
    insightsDirectors: 'Directed by',
    insightsWriters: 'Written by',
    insightsGuestStars: 'Guest Stars',
    insightsCast: 'Main Cast',
    insightsGallery: 'Scene Gallery',
    insightsVideos: 'Videos & Featurettes',
    insightsOpenImdb: 'Open on IMDb',
    insightsOpenWiki: 'Open on Wikipedia',
    insightsImdbHint: 'Set OmdbSettings:ApiKey to display live IMDb ratings',
    insightsVotes: 'votes',

    // 3-Level Social Notes
    notesShowTitle: 'Series Notes & Community',
    notesSeasonTitle: 'Season Notes',
    notesEpisodeTitle: 'Episode Notes',
    notesFilterAll: 'All',
    notesFilterMine: 'Mine',
    notesFilterCommunity: 'Community',
    notesPlaceholderShow: 'Share your thoughts, review, or notes about this series/movie...',
    notesPlaceholderSeason: 'What did you think of this season? Best arcs, standout moments...',
    notesPlaceholderEpisode: 'Note what stood out in this episode to remember or discuss...',
    notesVisibilityPublic: 'Public (Community)',
    notesVisibilityPrivate: 'Private (Only me)',
    notesContainsSpoilers: 'Contains spoilers',
    notesSubmit: 'Post note',
    notesUpdate: 'Save changes',
    notesYouBadge: 'You',
    notesSpoilerBadge: 'Spoiler',
    notesSpoilerHidden: 'This note is marked as containing spoilers.',
    notesSpoilerReveal: 'Reveal note',
    notesEmptyAll: 'No notes yet. Be the first to share your thoughts!',
    notesEmptyMine: 'You have not written any notes here yet.',
    notesEmptyCommunity: 'No public community notes yet.',
    toastNoteSaved: 'Note saved!',
    toastNoteDeleted: 'Note deleted.',

    // Anonymous Handle & Email Verification
    registerHandleLabel: 'Anonymous community handle (@handle)',
    registerHandleHelper: 'Auto-generated to keep your email private. Customize now or later.',
    registerHandleRoll: 'Generate another',
    verifyPendingTitle: 'Account created! Verify your email',
    verifyPendingDesc: 'We sent a verification link to your email address. In the community, your public notes appear only under your anonymous handle:',
    verifyDevBannerTitle: 'Development mode (Dev provider)',
    verifyDevBannerDesc: 'No SMTP/Resend provider is configured locally. Use the button below to test verification right now:',
    verifyDevConfirmBtn: 'Verify email now (Dev)',
    verifyResendBtn: 'Resend verification email',
    verifyResentToast: 'If the email exists, a new verification link has been sent!',
    verifyGoLoginBtn: 'Go to Sign In',
    verifyChecking: 'Verifying your confirmation link...',
    verifySuccessTitle: 'Email verified successfully!',
    verifySuccessDesc: 'Your account is verified and ready to participate in the community with your anonymous handle.',
    verifyErrorTitle: 'Invalid or expired link',
    verifyErrorDesc: 'We could not verify your email with this link. Please request a new one.',
    profileHandleLabel: 'Anonymous handle (@handle)',
    profileEmailVerified: 'Email verified',
    profileEmailUnverified: 'Email verification pending',
    statsExcludedNotice: 'episodes marked "off timeline" are hidden from daily charts while still counting toward your totals above.',

    // Statistics & History (/stats)
    statsTitle: 'Statistics & Watch History',
    statsSubtitle: 'Explore your watching pace, genre breakdown, ratings, and recent activity.',
    statsAvgRating: 'Average rating',
    statsRatedTitles: 'rated titles',
    statsBestStreak: 'Best streak',
    statsPeriodLabel: 'Range',
    period30d: '30 days',
    period90d: '90 days',
    period1y: '1 year',
    periodAll: 'All time',
    chartEpisodesTitle: 'Episodes per Day',
    chartEpisodesSub: 'Daily check-in frequency across your library',
    chartMinutesTitle: 'Minutes Watched per Day',
    chartMinutesSub: 'Daily accumulated watch duration',
    chartStatusTitle: 'Library by Status',
    chartStatusSub: 'Current breakdown of your tracked titles',
    chartGenresTitle: 'Top Genres',
    chartGenresSub: 'Most frequent genres in your collection',
    chartRatingsTitle: 'Rating Distribution',
    chartRatingsSub: 'Your 1 to 5 star scores',
    chartNoActivity: 'Check in watched episodes to populate your activity timeline.',
    chartNoRatings: 'Rate your titles with stars to see your rating distribution.',
    historyTitle: 'Recent Watch History',
    historySubtitle: 'Latest episodes and movies you marked as watched',
    historyEmpty: 'No watch history recorded yet.',
    tooltipEpisodes: 'episodes',
    tooltipMinutes: 'min',
    tooltipTitles: 'titles',

    // Profile
    profileLoading: 'Loading profile...',
    profileNotFound: 'Profile not found.',
    profileMemberSince: 'SeriesTracker Collector',
    profileStatsTitles: 'Tracked titles',
    profileOpenStats: 'View full statistics',
    profileTabAbout: 'About',
    profileTabPhotos: 'Photos',
    profileAboutTitle: 'About',
    profileEditBtn: 'Edit profile',
    profileCancelBtn: 'Cancel',
    profileSaveBtn: 'Save changes',
    profileNoBio: 'No bio added yet. Share your favorite genres and series!',
    profilePhotosTitle: 'Profile Photos',
    profileAddPhoto: 'Add photo',
    profileNoPhotos: 'No photos uploaded yet.',
    profileDisplayName: 'Display name',
    profileBioLabel: 'Bio',

    // HomePage
    homeNavStory: 'The Story',
    homeNavShowcase: 'Live Preview',
    homeNavFeatures: 'Features',
    homeNavThemes: 'Themes',
    homeBadge: 'TV SERIES & MOVIES · CALM WATCHING',
    homeHeroTitle1: 'Keep every series in sync',
    homeHeroTitle2: 'without losing the thread.',
    homeHeroSubtitle: 'Bring active and finished shows into one calm hub, see upcoming release dates and season finales at a glance, and recall any iconic episode in seconds.',
    homeHeroScrollHint: 'Scroll to follow the story',
    homeCtaPrimary: 'Get Started Free',
    homeCtaSecondary: 'Sign In',
    homeCtaDashboard: 'Open My Library',
    homeFeaturesHeading: 'Built for TV & cinema enthusiasts',
    homeFeaturesSub: 'Cinematic, clutter-free design calibrated for crisp readability on every display.',
    homeFeat1Title: 'Episode & Movie Tracking',
    homeFeat1Desc: 'Check in single episodes or full seasons, organize across 5 statuses, and rate from 1 to 5 stars.',
    homeFeat2Title: 'Global TMDB Search',
    homeFeat2Desc: 'Discover any series or film in seconds with crisp 2:3 posters, full metadata, and synced seasons.',
    homeFeat3Title: 'Release Calendar & Analytics',
    homeFeat3Desc: 'Know exactly what airs this week and explore interactive charts for hours watched, genres, and streaks.',
    homeFinalTitle: 'Ready to get your watchlist out of your head?',
    homeFinalSub: 'Create a free account in seconds — an anonymous @handle is generated automatically and your library stays synced in the cloud.',
    homeFinalCta: 'Create Free Account',
    homeFooter: 'SeriesTracker',
    homeTmdbNotice: 'This product uses the TMDB API but is not endorsed or certified by TMDB.',
    homeTrendingBadge: 'Trending',
    authBackdropLabel: 'Featured right now',
    authPasswordShow: 'Show password',
    authPasswordHide: 'Hide password',
    authHandlePreviewLabel: 'Your public community identity',
    authSwitchLogin: 'Sign In',
    authSwitchRegister: 'Sign Up',

    // Scrollytelling Chapters
    storyCh1Eyebrow: 'CHAPTER 01 · THE MENTAL CLUTTER',
    storyCh1Title: 'Five shows in progress. Zero certainty when the next episode drops.',
    storyCh1Body: 'Jumping across streaming apps turns relaxing into quiet anxiety: when does the next episode air? Did that season already wrap? SeriesTracker pulls every active title into one calm release radar.',
    storyCh1Pain1: 'When does Severance Ep. 9 drop?',
    storyCh1Pain2: 'Did The Boys season already end?',
    storyCh1Pain3: 'Which Dark episode did I stop on?',
    storyCh1Caption: 'Severance · The relief of seeing your week at a glance',

    storyCh2Eyebrow: 'CHAPTER 02 · EPISODE X-RAY',
    storyCh2Title: 'Months later, a one-line blurb never reminds you why Ozymandias broke television.',
    storyCh2Body: 'When a season returns after a long hiatus, you shouldn’t risk accidental spoilers hunting wikis. On-demand Episode X-Ray blends TMDB stills, IMDb/TMDB ratings, and full Wikipedia recaps behind a clickable spoiler shield.',
    storyCh2Caption: 'Breaking Bad · S05E14 "Ozymandias" — switch stills and click the spoiler shield',
    storyOzyTeaser: 'Everyone copes with radically changed circumstances.',
    storyOzyPlot: 'In the To’hajiilee desert, Hank’s arrest collapses as Jack’s gang arrives. Walt begs for his brother-in-law’s life by offering his entire buried fortune, only to watch Hank executed and Jesse taken captive — shattering Walt’s family and forcing him to disappear from Albuquerque.',

    storyCh3Eyebrow: 'CHAPTER 03 · HONEST WATCH HISTORY',
    storyCh3Title: 'You binged Better Call Saul in 2022 — not 63 episodes today.',
    storyCh3Body: 'When logging past seasons, pick from 4 watch-date modes: Now, Original air date, Custom date, or Off timeline. Your total hours count accurately without faking spikes in your charts or streak.',
    storyCh3Caption: 'Better Call Saul · Try all 4 watch-date modes live below',
    storyDateSimTimelineImpact: 'Daily chart impact',
    storyDateSimClean: 'Clean timeline · zero artificial spike',
    storyDateSimToday: 'Logs today and counts toward current streak',
    storyDateSimAir: 'Maps across original air dates (2015–2022)',
    storyDateSimCustom: 'Logs on the exact calendar date you pick',

    storyCh4Eyebrow: 'CHAPTER 04 · NOTES & COMMUNITY',
    storyCh4Title: 'Organize theories before premiere night — privately or with anonymous fans.',
    storyCh4Body: 'Keep reminders and takes at Series, Season, or Episode level. Every account gets an automatic anonymous @handle, and spoiler-tagged notes stay blurred until you choose to reveal them.',
    storyCh4Caption: 'The Boys · Click the card to unblur the spoiler note and like',
    storySampleNoteText: 'That closing-shot callback completely reframes the pilot episode — definitely rewatch the hallway scene before next season drops!',
    storySampleNoteScope: 'Season 4 Note · Public',

    // Bento Grid & Interactive Playground
    homeBentoHeading: 'Crafted down to the smallest detail',
    homeBentoSub: 'Every surface, interaction, and cloud layer is built for real daily use — on any screen.',
    homeBentoThemeTitle: '2 Dual-Cue Palettes × Dark & Light',
    homeBentoThemeDesc: 'Switch live between Cinema Atelier and Aurora Studio, calibrated for VA/TN gaming monitors and IPS displays.',
    homeBentoI18nTitle: 'Instant Bilingual (EN / PT-BR)',
    homeBentoI18nDesc: 'Interface copy, relative countdowns, genres, and Wikipedia recaps adapt immediately to your language.',
    homeBentoStatsTitle: 'Apache ECharts Analytics',
    homeBentoStatsDesc: 'Interactive Small Multiples with zoom brushes, top genres, ratings, and crisp tabular numerals.',
    homeBentoCloudTitle: 'Live Production on AWS & Neon',
    homeBentoCloudDesc: 'React 19 on private S3 + CloudFront HTTPS, .NET 10 ARM64 Docker API, and Serverless PostgreSQL with first-party cookies.',
    homePlayBadge: 'LIVE INTERACTIVE DEMO · CLICK WITHOUT SIGNING IN',
    homePlayTabRadar: 'Library & Radar',
    homePlayTabXray: 'X-Ray (Ozymandias)',
    homePlayTabHistory: 'Dates & Notes',

    // Variant Evaluation Dock (A/B/n Preview)
    homeVariantLabel: 'Landing',
    homeVariantA: 'A · Sticky Split',
    homeVariantB: 'B · Full Cinema',
    homeVariantC: 'C · Playground',
    homeVariantRandom: 'Random',
    homeVariantRandomOn: 'A/B/n mode ON (rotates each visit)',
    homeVariantRandomOff: 'Enable A/B/n random rotation per visit',
    homeVariantHide: 'Hide preview dock',

    // Auth & Errors
    loginTitle: 'Welcome back',
    loginSubtitle: 'Sign in to continue tracking your TV shows and movies.',
    loginEmail: 'Email',
    loginPassword: 'Password',
    loginSubmit: 'Sign In',
    loginNoAccount: "Don't have an account yet?",
    loginCreateLink: 'Sign Up',
    registerTitle: 'Create your account',
    registerSubtitle: 'Start organizing your personal media library for free.',
    registerName: 'Display name',
    registerSubmit: 'Create account',
    registerHasAccount: 'Already have an account?',
    registerSignInLink: 'Sign In',
    notFoundTitle: 'Page not found',
    notFoundDesc: 'The title or page you are looking for does not exist or was moved.',
    serverErrorTitle: 'Server error',
    serverErrorDesc: 'An unexpected error occurred while processing your request.',
    returnDashboard: 'Return to My Library',

    // AI Assistants & MCP
    aiPageTitle: 'SeriesTracker in your AI assistant',
    aiPageSubtitle:
      'Connect Claude, ChatGPT, Mistral Vibe, or Antigravity with a single MCP address. Check your library, add shows, and mark watched episodes in natural language.',
    aiConnectorUrlLabel: 'MCP Connector Address (Streamable HTTP)',
    aiCopyUrl: 'Copy address',
    aiCopiedBtn: 'Copied',
    aiCopied: 'Copied to clipboard!',
    aiCopyFailed: 'Could not copy to clipboard.',
    aiCopyConfig: 'Copy JSON',
    aiCopyToken: 'Copy token',
    aiExamplesTitle: 'Example prompts (click to copy):',
    aiExample1: 'What should I watch tonight?',
    aiExample2: 'Where am I in The Bear?',
    aiExample3: 'I finished episode 4, check it off',
    aiExample4: 'Add Severance and mark season 1 as watched',
    aiExample5: 'Which episodes come out this week?',
    aiHowToConnect: 'How to connect your assistant',
    aiGuideAntigravityIntro:
      'In Antigravity, open Options (...) → MCP Servers → Manage MCP Servers → View raw config (mcp_config.json) and add the server below. Supports automatic OAuth 2.1 or Personal Access Tokens:',
    aiGuideAntigravityPatHint:
      'Local dev tip: generate a Personal Access Token below to connect to localhost without public HTTPS.',
    aiGuideClaudeStep1: 'In Claude (web/app), open Customize → Connectors → + Add → Add custom connector.',
    aiGuideClaudeStep2: 'Paste the connector address:',
    aiGuideClaudeStep3: 'Sign in with your SeriesTracker account and click Authorize access.',
    aiGuideChatGptStep1: 'In ChatGPT (web), open Plugins / Connectors and click Add custom MCP server.',
    aiGuideChatGptStep2: 'Name: SeriesTracker · Connection: OAuth · Address:',
    aiGuideChatGptStep3: 'Confirm and sign in with your SeriesTracker account to authorize.',
    aiGuideVibeStep1: 'In Mistral Vibe (chat.mistral.ai), open Connectors → + Add Connector → Custom MCP Connector.',
    aiGuideVibeStep2: 'Name: SeriesTracker · Address:',
    aiGuideVibeStep3: 'Click Connect and authorize your SeriesTracker account.',
    aiCapReadTitle: 'Look up',
    aiCapRead1: 'Your library, progress, and up-next episodes',
    aiCapRead2: 'Episodes airing this week and returning shows',
    aiCapRead3: 'Viewing stats, history, notes, trending & recommendations',
    aiCapRead4: 'Searching the TMDB catalog for series & movies',
    aiCapWriteTitle: 'Change, when you ask',
    aiCapWrite1: 'Add TV shows or movies to your library',
    aiCapWrite2: 'Mark an episode, full season, or up to SxxEyy watched',
    aiCapWrite3: 'Update status, star rating, or favorites',
    aiCapWrite4: 'Save notes on shows, seasons, or episodes',
    aiCapNeverTitle: 'Never',
    aiCapNever1: 'Delete titles or watch history from your library',
    aiCapNever2: 'See your email address or account credentials',
    aiCapNever3: 'Access your followers, photos, or delete your account',
    aiConnectedTitle: 'Connected assistants (OAuth 2.1)',
    aiConnectedSubtitle: 'Revoke access for any assistant immediately at any time.',
    aiConnectedEmpty: 'No assistants connected via OAuth yet.',
    aiConnectedAt: 'Connected',
    aiLastUsed: 'Last used',
    aiDisconnect: 'Disconnect',
    aiGrantRevoked: 'Assistant disconnected.',
    aiTokensTitle: 'Personal MCP tokens (IDEs & Local Testing)',
    aiTokensSubtitle:
      'Direct Authorization: Bearer alternative for Antigravity, Cursor, VS Code, or MCP Inspector.',
    aiTokenNameLabel: 'Token name',
    aiTokenNamePlaceholder: 'e.g. Antigravity Local',
    aiTokenScopeLabel: 'Permission',
    aiScopeReadWrite: 'Read & write',
    aiScopeReadOnly: 'Read only',
    aiCreateTokenBtn: 'Generate token',
    aiTokenCreated: 'Personal token generated!',
    aiTokenRevoked: 'Token revoked.',
    aiTokenCreatedOnceWarning: 'Copy your token now — for security it will not be shown again:',
    aiTokensEmpty: 'No active personal tokens.',
    aiCreatedAt: 'Created',
    aiRevokeToken: 'Revoke token',
    aiActionError: 'Could not complete the request.',

    // OAuth Consent Screen
    aiOAuthValidating: 'Validating authorization request...',
    aiOAuthInvalidRequest: 'Invalid or expired OAuth request.',
    aiOAuthBackToAi: 'Back to AI Assistants',
    aiOAuthTitle: '{client} wants to access your SeriesTracker',
    aiOAuthSubtitle: 'Review the requested permissions before connecting this AI assistant to your account.',
    aiOAuthSignedInAs: 'Signed in as',
    aiOAuthCanDo: 'This assistant will be able to:',
    aiOAuthPermRead: 'Look up your library, progress, upcoming releases, stats, recommendations, and notes.',
    aiOAuthPermWrite: 'Add titles, mark episodes/seasons watched, update status/ratings/favorites, and add notes when you ask.',
    aiOAuthNeverDo: 'This assistant will NEVER be able to:',
    aiOAuthNeverDelete: 'Remove titles from your library or delete your account.',
    aiOAuthNeverPrivate: 'See your email address, password, followers, or private photos.',
    aiOAuthDeny: 'Cancel',
    aiOAuthApprove: 'Authorize access',
    aiOAuthAuthorizing: 'Authorizing...',
    aiOAuthApproveError: 'Could not complete authorization.',
    aiOAuthRevokeHint: 'You can disconnect this assistant at any time in AI Assistants.',
  },
} as const;

export type MessageKey = keyof (typeof MESSAGES)['pt-BR'];

const GENRE_PT_MAP: Record<string, string> = {
  'Action & Adventure': 'Ação e Aventura',
  Action: 'Ação',
  Adventure: 'Aventura',
  Animation: 'Animação',
  Comedy: 'Comédia',
  Crime: 'Crime',
  Documentary: 'Documentário',
  Drama: 'Drama',
  Family: 'Família',
  Fantasy: 'Fantasia',
  History: 'História',
  Horror: 'Terror',
  Kids: 'Infantil',
  Music: 'Música',
  Mystery: 'Mistério',
  News: 'Notícias',
  Reality: 'Reality',
  Romance: 'Romance',
  'Sci-Fi & Fantasy': 'Sci-Fi e Fantasia',
  'Science Fiction': 'Ficção Científica',
  Soap: 'Novela',
  Talk: 'Talk Show',
  Thriller: 'Suspense',
  'War & Politics': 'Guerra e Política',
  War: 'Guerra',
  Western: 'Faroeste',
};

type I18nContextValue = {
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  toggleLang: () => void;
  t: (key: MessageKey) => string;
  translateStatus: (status: UserShowStatus | string) => string;
  translateTmdbStatus: (status: string) => string;
  translateGenre: (genre: string) => string;
  formatShortDate: (isoDate?: string) => string;
  formatDateTime: (isoDate?: string) => string;
  formatMonthDay: (isoDate?: string) => { month: string; day: string };
  formatRelativeCountdown: (isoDate?: string) => string | null;
  formatDuration: (totalMinutes: number) => string;
  formatDays: (days: number) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<AppLanguage>(() => {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    return saved === 'en' || saved === 'pt-BR' ? saved : 'pt-BR';
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  }, [lang]);

  const setLang = (next: AppLanguage) => setLangState(next);
  const toggleLang = () => setLangState((prev) => (prev === 'pt-BR' ? 'en' : 'pt-BR'));

  const value = useMemo<I18nContextValue>(() => {
    const dict = MESSAGES[lang];
    const t = (key: MessageKey) => dict[key];

    const translateStatus = (status: UserShowStatus | string) => {
      switch (status) {
        case 'Watching':
          return dict.statusWatching;
        case 'PlanToWatch':
          return dict.statusPlanToWatch;
        case 'Completed':
          return dict.statusCompleted;
        case 'Paused':
          return dict.statusPaused;
        case 'Dropped':
          return dict.statusDropped;
        default:
          return status;
      }
    };

    const translateTmdbStatus = (status: string) => {
      switch (status) {
        case 'Returning Series':
          return dict.tmdbReturning;
        case 'Ended':
        case 'Concluded':
          return dict.tmdbEnded;
        case 'Canceled':
          return dict.tmdbCanceled;
        case 'Released':
          return dict.tmdbReleased;
        case 'In Production':
          return dict.tmdbInProduction;
        default:
          return status;
      }
    };

    const translateGenre = (genre: string) => {
      if (lang === 'pt-BR') return GENRE_PT_MAP[genre] ?? genre;
      return genre;
    };

    const parseLocalIsoDate = (isoDate?: string): Date | null => {
      if (!isoDate || isoDate === 'Unknown') return null;
      const parts = isoDate.split('-').map(Number);
      if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
        return new Date(parts[0], parts[1] - 1, parts[2]);
      }
      const d = new Date(isoDate);
      return Number.isNaN(d.getTime()) ? null : d;
    };

    const formatShortDate = (isoDate?: string) => {
      const date = parseLocalIsoDate(isoDate);
      if (!date) return '—';
      return new Intl.DateTimeFormat(lang, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
        .format(date)
        .replace(/\.$/, '');
    };

    const formatDateTime = (isoDate?: string) => {
      if (!isoDate) return '—';
      const date = new Date(isoDate);
      if (Number.isNaN(date.getTime())) return '—';
      return new Intl.DateTimeFormat(lang, {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(date);
    };

    const formatMonthDay = (isoDate?: string) => {
      const date = parseLocalIsoDate(isoDate);
      if (!date) return { month: '---', day: '--' };
      const month = new Intl.DateTimeFormat(lang, { month: 'short' })
        .format(date)
        .replace('.', '')
        .toUpperCase();
      const day = String(date.getDate()).padStart(2, '0');
      return { month, day };
    };

    const formatRelativeCountdown = (isoDate?: string) => {
      const date = parseLocalIsoDate(isoDate);
      if (!date) return null;
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const diffDays = Math.round((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays < 0) return null;
      if (diffDays === 0) return dict.relToday;
      if (diffDays === 1) return dict.relTomorrow;
      return dict.relInDays.replace('{n}', String(diffDays));
    };

    const formatDuration = (totalMinutes: number) => {
      if (!totalMinutes || totalMinutes <= 0) return '0h';
      const hours = Math.floor(totalMinutes / 60);
      const mins = totalMinutes % 60;
      if (hours >= 24) {
        const days = Math.floor(hours / 24);
        const remHours = hours % 24;
        return `${days}d ${remHours}h`;
      }
      if (hours > 0) return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
      return `${mins}m`;
    };

    const formatDays = (days: number) => {
      if (lang === 'pt-BR') return days === 1 ? '1 dia' : `${days} dias`;
      return days === 1 ? '1 day' : `${days} days`;
    };

    return {
      lang,
      setLang,
      toggleLang,
      t,
      translateStatus,
      translateTmdbStatus,
      translateGenre,
      formatShortDate,
      formatDateTime,
      formatMonthDay,
      formatRelativeCountdown,
      formatDuration,
      formatDays,
    };
  }, [lang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
