import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { env } from '../config/env';

let io: Server | null = null;

export interface PriceUpdateEventPayload {
  marketPriceId: string;
  smartphoneId: string;
  smartphoneSlug: string;
  model: string;
  brandName: string;
  marketId: string;
  marketName: string;
  cityName: string;
  countryName: string;
  variantLabel: string;
  currency: string;
  priceAmount: number;
  previousPriceAmount: number | null;
  priceDifference: number | null;
  percentageChange: number | null;
  priceCategory: string;
  verificationStatus: string;
  dataSourceName: string;
  collectedAt: string;
}

export function initSocket(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: {
      origin: env.FRONTEND_URL,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.on('connection', (socket: Socket) => {
    socket.on('join:market', (marketId: string) => {
      if (typeof marketId === 'string' && marketId.length > 0 && marketId.length < 64) {
        socket.join(`market:${marketId}`);
      }
    });

    socket.on('leave:market', (marketId: string) => {
      if (typeof marketId === 'string') {
        socket.leave(`market:${marketId}`);
      }
    });

    socket.on('join:smartphone', (smartphoneId: string) => {
      if (typeof smartphoneId === 'string' && smartphoneId.length > 0 && smartphoneId.length < 64) {
        socket.join(`smartphone:${smartphoneId}`);
      }
    });

    socket.on('leave:smartphone', (smartphoneId: string) => {
      if (typeof smartphoneId === 'string') {
        socket.leave(`smartphone:${smartphoneId}`);
      }
    });
  });

  return io;
}

export function emitPriceUpdated(payload: PriceUpdateEventPayload): void {
  if (!io) return;

  io.emit('price:updated', payload);
  io.to(`market:${payload.marketId}`).emit('market:price_updated', payload);
  io.to(`smartphone:${payload.smartphoneId}`).emit('smartphone:price_updated', payload);
}
