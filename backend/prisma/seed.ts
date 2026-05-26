import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const NOW = new Date();
const minus = (h: number) => new Date(NOW.getTime() - h * 60 * 60 * 1000);

const seedData = [
  { name: 'Black November · Pluri Marcas', slug: 'black-november-pluri-2026', status: 'ACTIVE' as const, hasReg: true, hasInst: true, hoursAgo: 2 },
  { name: 'Cashback Premium · Q2', slug: 'cashback-premium-q2-2026', status: 'ACTIVE' as const, hasReg: true, hasInst: false, hoursAgo: 7 },
  { name: 'Top Lojistas · Edição Verão', slug: 'top-lojistas-verao-2026', status: 'ACTIVE' as const, hasReg: true, hasInst: true, hoursAgo: 96 },
  { name: 'Indique e Ganhe · Renovação', slug: 'indique-ganhe-renovacao', status: 'DRAFT' as const, hasReg: false, hasInst: false, hoursAgo: 30 },
  { name: 'Resgate Acelerado · Tier Carbon', slug: 'resgate-acelerado-carbon', status: 'DRAFT' as const, hasReg: true, hasInst: false, hoursAgo: 1100 },
  { name: 'Plano Família · Lançamento', slug: 'plano-familia-lancamento', status: 'DRAFT' as const, hasReg: false, hasInst: false, hoursAgo: 200 },
  { name: 'Programa Frequência · Setembro', slug: 'programa-frequencia-setembro', status: 'PAUSED' as const, hasReg: true, hasInst: true, hoursAgo: 50 },
  { name: 'Volta às Aulas · 2026', slug: 'volta-aulas-2026', status: 'PAUSED' as const, hasReg: true, hasInst: true, hoursAgo: 720 },
  { name: 'Aniversário Cliente · Q3', slug: 'aniversario-cliente-q3', status: 'ARCHIVED' as const, hasReg: true, hasInst: true, hoursAgo: 1100 },
  { name: 'Liquida Outubro · 2025', slug: 'liquida-outubro-2025', status: 'ARCHIVED' as const, hasReg: true, hasInst: true, hoursAgo: 5000 },
];

const baseDescription = `A campanha oferece cashback acelerado em parceiros selecionados.

Participam clientes ativos das marcas elegíveis, com cashback de 5% a 15% sobre o valor das compras qualificadas, limitado a R$ 500 por CPF/mês.

O cashback é creditado em até 30 dias úteis após a compra confirmada. Estornos cancelam o cashback proporcional. Cashback expira em 12 meses se não utilizado.

Não cumulativo com outras promoções pontuais nem com outros programas de cashback.

Esta campanha é regida pelo regulamento completo anexo a este registro. Em caso de divergência, prevalece o regulamento anexado.`;

async function main() {
  await prisma.campaign.deleteMany({});

  for (const item of seedData) {
    await prisma.campaign.create({
      data: {
        name: item.name,
        slug: item.slug,
        status: item.status,
        regulationDescription: baseDescription,
        regulationFileUrl: item.hasReg ? `/files/seed-${item.slug}-reg.pdf` : null,
        instructionFileUrl: item.hasInst ? `/files/seed-${item.slug}-inst.pdf` : null,
        createdAt: minus(item.hoursAgo + 24),
        updatedAt: minus(item.hoursAgo),
      },
    });
  }

  console.log(`✔ seeded ${seedData.length} campaigns`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
