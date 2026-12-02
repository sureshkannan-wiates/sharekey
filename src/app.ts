import express, { Request, Response } from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import AuthRouter from './api/routes/Auth.router';
import UserRouter from './api/routes/User.router';
import GroupRouter from './api/routes/Group.router';
import OtpRouter from './api/routes/Otp.router';
import NotificationRouter from './api/routes/Notification.router';

const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: true }));

const corsOptions = {
  origin: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'user_id'],
  credentials: true,
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

app.get('/sharekey-app/health', (_req: Request, res: Response) => {
  res.status(200).json({ message: 'ShareKey backend is healthy', data: { status: 'ok' } });
});

app.use('/sharekey-app/v1.0/auth', AuthRouter);
app.use('/sharekey-app/v1.0/users', UserRouter);
app.use('/sharekey-app/v1.0/groups', GroupRouter);
app.use('/sharekey-app/v1.0/otps', OtpRouter);
app.use('/sharekey-app/v1.0/notifications', NotificationRouter);

export default app;
