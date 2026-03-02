import nodemailer from 'nodemailer';
import { prisma } from '../db/prisma';
import { Sender } from '../types';

let defaultSender: Sender | null = null;

export async function initEtherealAccount(): Promise<Sender> {
  const existing = await prisma.sender.findFirst({ orderBy: { createdAt: 'asc' } });

  if (existing) {
    console.log(`✅ Using existing Ethereal account: ${existing.email}`);
    defaultSender = existing;
    return existing;
  }

  if (process.env.ETHEREAL_USER && process.env.ETHEREAL_PASS) {
    const sender = await upsertSender({
      email: process.env.ETHEREAL_USER,
      password: process.env.ETHEREAL_PASS,
      smtpHost: 'smtp.ethereal.email',
      smtpPort: 587,
      displayName: 'ReachInbox Sender 1',
      createdAt:  new Date()
    });
    console.log(`✅ Ethereal account from env: ${sender.email}`);
    return sender;
  }

  const testAccount = await nodemailer.createTestAccount();
  const sender = await upsertSender({
    email: testAccount.user,
    password: testAccount.pass,
    smtpHost: 'smtp.ethereal.email',
    smtpPort: 587,
    displayName: 'ReachInbox Sender 1',
    createdAt: new Date()
  });

  console.log(`✅ Created Ethereal account: ${testAccount.user}`);
  console.log(`📬 Preview URLs will be logged per email`);
  return sender;
}

async function upsertSender(data: Omit<Sender, 'id'>): Promise<Sender> {
  const sender = await prisma.sender.upsert({
    where: { email: data.email },
    update: { password: data.password },
    create: {
      email: data.email,
      password: data.password,
      smtpHost: data.smtpHost,
      smtpPort: data.smtpPort,
      displayName: data.displayName,
    },
  });
  defaultSender = sender;
  return sender;
}

export async function getSenderByEmail(email: string): Promise<Sender | null> {
  return prisma.sender.findUnique({ where: { email } });
}

export async function getAllSenders(): Promise<Sender[]> {
  return prisma.sender.findMany({ orderBy: { createdAt: 'asc' } });
}

export function getDefaultSender(): Sender | null {
  return defaultSender;
}

export async function createTransporter(sender: Sender): Promise<nodemailer.Transporter> {
  return nodemailer.createTransport({
    host: sender.smtpHost,
    port: sender.smtpPort,
    secure: false,
    auth: { user: sender.email, pass: sender.password },
  });
}

export async function sendEmail(
  sender: Sender,
  to: string,
  subject: string,
  body: string
): Promise<string> {
  const transporter = await createTransporter(sender);
  const info = await transporter.sendMail({
    from: `"${sender.displayName ?? 'ReachInbox'}" <${sender.email}>`,
    to,
    subject,
    html: body,
    text: body.replace(/<[^>]*>/g, ''),
  });
  const previewUrl = nodemailer.getTestMessageUrl(info);
  console.log(`📧 Sent to ${to} | Preview: ${previewUrl}`);
  return info.messageId;
}