export interface WhatsAppConfig {
  id: string;
  groupLink: string;
  chatLink: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export const defaultWhatsAppConfig: WhatsAppConfig = {
  id: 'default',
  groupLink: 'https://chat.whatsapp.com/G15dDnM5dE88ehL14tFORc',
  chatLink: '',
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};
