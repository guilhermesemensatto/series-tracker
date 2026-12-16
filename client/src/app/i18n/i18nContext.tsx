import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { UserShowStatus } from '../../lib/types/shows';

export type AppLanguage = 'pt-BR' | 'en';

const LANG_STORAGE_KEY = 'st_language';

const MESSAGES = {
  'pt-BR': {
    // Brand & Nav
    brandName: 'SeriesTracker',
    navLibrary: 'Minha Biblioteca',
    navStats: 'Estatísticas',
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
    themePaletteLabel: 'Paleta de Cores',
    palettePrism: 'Cinema Prism',
    palettePrismDesc: 'Azul-noite, coral e ciano',
    paletteMarquee: 'Velvet Marquee',
    paletteMarqueeDesc: 'Obsidiana, violeta e dourado',
    paletteCyberpunk: 'Cyberpunk',
    paletteCyberpunkDesc: 'Neon magenta, ciano e amarelo',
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
    sidebarNoUpcoming: 'Nenhum lançamento previsto nos próximos dias para seus títulos ativos.',
    sidebarEndedTitle: 'Séries Finalizadas',
    sidebarNoEnded: 'Nenhuma série finalizada na sua biblioteca.',
    sidebarEndedOn: 'Finalizada em',
    sidebarShowAll: 'Ver todas',
    sidebarShowLess: 'Mostrar menos',
    relToday: 'Hoje',
    relTomorrow: 'Amanhã',
    relInDays: 'Em {n} dias',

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
    homeNavFeatures: 'Recursos',
    homeNavThemes: 'Visual',
    homeBadge: 'SÉRIES & FILMES · AGENDA INTELIGENTE',
    homeHeroTitle1: 'Nunca mais perca',
    homeHeroTitle2: 'um episódio ou estreia.',
    homeHeroSubtitle: 'Organize séries e filmes em um só lugar, acompanhe seu progresso real por episódio, avalie com estrelas e receba sua agenda personalizada.',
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
    homeFinalTitle: 'Pronto para organizar sua maratona?',
    homeFinalCta: 'Criar conta gratuita',
    homeFooter: 'SeriesTracker · Dados e imagens fornecidos por TMDB.',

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
  },
  en: {
    // Brand & Nav
    brandName: 'SeriesTracker',
    navLibrary: 'My Library',
    navStats: 'Statistics',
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
    themePaletteLabel: 'Color Palette',
    palettePrism: 'Cinema Prism',
    palettePrismDesc: 'Midnight indigo, coral & cyan',
    paletteMarquee: 'Velvet Marquee',
    paletteMarqueeDesc: 'Amethyst obsidian, violet & gold',
    paletteCyberpunk: 'Cyberpunk',
    paletteCyberpunkDesc: 'Neon magenta, cyber cyan & yellow',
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
    sidebarNoUpcoming: 'No upcoming releases scheduled for your active titles.',
    sidebarEndedTitle: 'Ended Series',
    sidebarNoEnded: 'No ended series in your library yet.',
    sidebarEndedOn: 'Ended',
    sidebarShowAll: 'Show all',
    sidebarShowLess: 'Show less',
    relToday: 'Today',
    relTomorrow: 'Tomorrow',
    relInDays: 'In {n} days',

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
    homeNavFeatures: 'Features',
    homeNavThemes: 'Themes',
    homeBadge: 'TV SERIES & MOVIES · SMART SCHEDULE',
    homeHeroTitle1: 'Never miss another',
    homeHeroTitle2: 'episode or premiere.',
    homeHeroSubtitle: 'Track TV series and movies in one expressive workspace, monitor real episode progress, rate with stars, and follow your personal release calendar.',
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
    homeFinalTitle: 'Ready to master your watchlist?',
    homeFinalCta: 'Create Free Account',
    homeFooter: 'SeriesTracker · Metadata and imagery powered by TMDB.',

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
