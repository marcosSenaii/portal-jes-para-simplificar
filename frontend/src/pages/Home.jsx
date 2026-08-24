import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FiActivity,
  FiUsers,
  FiCalendar,
  FiBarChart2,
  FiGitBranch,
  FiAward,
  FiArrowRight,
} from 'react-icons/fi';
import Card from '../components/ui/Card.jsx';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';

// Dados de vitrine — meramente ilustrativos, para compor a identidade visual.
// A integração com dados reais acontece a partir da Sprint 3 em diante.
const SHOWCASE_STATS = [
  { label: 'Modalidades', value: '—' },
  { label: 'Equipes', value: '—' },
  { label: 'Partidas', value: '—' },
];

const FEATURES = [
  {
    icon: FiActivity,
    title: 'Modalidades',
    description: 'Confira todas as modalidades esportivas do JES, categorias e naipes.',
    to: '/modalidades',
  },
  {
    icon: FiUsers,
    title: 'Equipes',
    description: 'Times, alunos e professores responsáveis de cada modalidade.',
    to: '/equipes',
  },
  {
    icon: FiCalendar,
    title: 'Jogos',
    description: 'Confrontos, locais e horários de todas as partidas.',
    to: '/jogos',
  },
  {
    icon: FiBarChart2,
    title: 'Classificação',
    description: 'Tabelas atualizadas automaticamente a cada resultado lançado.',
    to: '/classificacao',
  },
  {
    icon: FiGitBranch,
    title: 'Chaveamento',
    description: 'Fases eliminatórias, com o avanço automático dos vencedores.',
    to: '/chaveamento',
  },
  {
    icon: FiAward,
    title: 'Hall da Fama',
    description: 'Os MVPs eleitos em cada edição do campeonato.',
    to: '/mvps',
  },
];

export default function Home() {
  return (
    <div className="flex flex-col gap-16">
      {/* HERO — elemento de assinatura visual: faixa estilo placar esportivo */}
      <section className="scoreboard-clip hero-grid-bg relative -mx-4 -mt-4 overflow-hidden bg-ink-950 px-6 pb-16 pt-14 text-white md:-mx-6 md:-mt-6 md:px-12">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 text-center">
          <Badge variant="live" pulse>
            Edição 2026
          </Badge>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="font-display text-4xl font-extrabold leading-tight tracking-tight md:text-6xl"
          >
            JOGOS ESTUDANTIS <span className="text-accent-400">SESI</span>
          </motion.h1>

          <p className="max-w-xl text-sm text-slate-300 md:text-base">
            Confrontos, chaveamentos, classificação e muito mais — tudo em um só lugar,
            atualizado em tempo real.
          </p>

          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/classificacao">
              <Button variant="accent" icon={FiArrowRight}>
                Ver classificação
              </Button>
            </Link>
          </div>

          <div className="mt-6 grid w-full max-w-md grid-cols-3 gap-4 border-t border-white/10 pt-6">
            {SHOWCASE_STATS.map((stat) => (
              <div key={stat.label}>
                <p className="font-display text-2xl font-bold text-accent-300">{stat.value}</p>
                <p className="eyebrow !text-slate-400">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* GRID DE FUNCIONALIDADES */}
      <section className="mx-auto w-full max-w-6xl">
        <div className="mb-8 text-center">
          <p className="eyebrow">Explore o portal</p>
          <h2 className="mt-2 font-display text-2xl font-bold text-slate-800 dark:text-white md:text-3xl">
            Tudo sobre o campeonato, em um clique
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description, to }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
            >
              <Link to={to}>
                <Card interactive className="h-full">
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-primary-500/10 text-primary-600 dark:text-primary-300">
                    <Icon size={20} />
                  </div>
                  <h3 className="font-display text-base font-semibold text-slate-800 dark:text-white">
                    {title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}
