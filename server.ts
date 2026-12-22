import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import type { PersonnelRecord, UserProfile } from './src/types/index.ts';
import {
  bulkDeleteIncidents,
  createIncident,
  createNotification,
  deleteIncident,
  deletePersonnel,
  exportIncidents,
  getAllIncidents,
  getAllPersonnel,
  getIncidentById,
  getIncidentsCount,
  getNotifications,
  getSettings,
  getUsers,
  importPersonnelBulk,
  initDatabase,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  resetDatabaseToInitial,
  saveSettings,
  updateIncident,
  upsertPersonnel,
  upsertUser,
  deleteUser,
} from './server/db.ts';

function normalizeMountPath(raw?: string): string {
  const trimmed = (raw || '/accident').trim();
  if (!trimmed || trimmed === '/') {
    return '';
  }
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.replace(/\/+$/, '');
}

function resolvePort(): number {
  const portFlagIndex = process.argv.findIndex((arg) => arg === '--port' || arg === '-p');
  if (portFlagIndex !== -1 && process.argv[portFlagIndex + 1]) {
    const cliPort = Number(process.argv[portFlagIndex + 1]);
    if (Number.isInteger(cliPort) && cliPort > 0) {
      return cliPort;
    }
  }

  // Avoid port collision when container NGINX_PORT equals injected PORT
  if (
    process.env.PORT &&
    process.env.NGINX_PORT &&
    process.env.PORT === process.env.NGINX_PORT &&
    process.env.DEFAULT_APP_PORT
  ) {
    const fallbackPort = Number(process.env.DEFAULT_APP_PORT);
    if (Number.isInteger(fallbackPort) && fallbackPort > 0) {
      return fallbackPort;
    }
  }

  const envPort = Number(process.env.PORT);
  if (Number.isInteger(envPort) && envPort > 0) {
    return envPort;
  }

  return 3004;
}

function resolveHost(): string {
  const hostFlagIndex = process.argv.findIndex((arg) => arg === '--host');
  if (hostFlagIndex !== -1 && process.argv[hostFlagIndex + 1]) {
    return process.argv[hostFlagIndex + 1];
  }
  return process.env.HOST || '0.0.0.0';
}

async function startServer(): Promise<void> {
  initDatabase();

  const app = express();
  const port = resolvePort();
  const host = resolveHost();
  const mountPath = normalizeMountPath(process.env.BASE_PATH);
  const baseWithSlash = mountPath ? `${mountPath}/` : '/';
  const apiPrefix = `${mountPath}/api`;
  const isProduction = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');
  app.use(express.json({ limit: '5mb' }));

  // --- API Router ---
  const apiRouter = express.Router();

  apiRouter.get('/health', (_req: Request, res: Response) => {
    try {
      const count = getIncidentsCount();
      res.json({
        status: 'ok',
        records: count,
        basePath: baseWithSlash,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Health check failed:', error);
      res.status(500).json({ error: 'خطا در بررسی وضعیت سرور و پایگاه داده' });
    }
  });

  // Important: Register static action routes BEFORE :id route
  apiRouter.get('/incidents/export', (_req: Request, res: Response) => {
    try {
      const records = exportIncidents();
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="accidents-export-${new Date().toISOString().slice(0, 10)}.json"`
      );
      res.json({
        exportedAt: new Date().toISOString(),
        total: records.length,
        incidents: records,
      });
    } catch (error) {
      console.error('Export incidents failed:', error);
      res.status(500).json({ error: 'خطا در خروجی گرفتن اطلاعات حوادث' });
    }
  });

  apiRouter.post('/incidents/bulk-delete', (req: Request, res: Response) => {
    try {
      const ids = Array.isArray(req.body?.ids) ? (req.body.ids as string[]) : [];
      if (ids.length === 0) {
        res.status(400).json({ error: 'لیست شناسه‌های انتخابی معتبر نیست' });
        return;
      }
      const deletedCount = bulkDeleteIncidents(ids);
      res.json({ deletedCount, remainingCount: getIncidentsCount() });
    } catch (error) {
      console.error('Bulk delete failed:', error);
      res.status(500).json({ error: 'خطا در حذف گروهی پرونده‌ها' });
    }
  });

  apiRouter.post('/incidents/reset', (_req: Request, res: Response) => {
    try {
      const incidents = resetDatabaseToInitial();
      res.json({ message: 'داده‌ها به وضعیت اولیه بازنشانی شد', incidents });
    } catch (error) {
      console.error('Reset database failed:', error);
      res.status(500).json({ error: 'خطا در بازنشانی اطلاعات اولیه' });
    }
  });

  apiRouter.get('/incidents', (_req: Request, res: Response) => {
    try {
      const incidents = getAllIncidents();
      res.json(incidents);
    } catch (error) {
      console.error('List incidents failed:', error);
      res.status(500).json({ error: 'خطا در دریافت لیست حوادث' });
    }
  });

  apiRouter.get('/incidents/:id', (req: Request, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id) {
        res.status(400).json({ error: 'شناسه پرونده نامعتبر است' });
        return;
      }
      const incident = getIncidentById(id);
      if (!incident) {
        res.status(404).json({ error: 'پرونده حادثه مورد نظر یافت نشد' });
        return;
      }
      res.json(incident);
    } catch (error) {
      console.error('Get incident failed:', error);
      res.status(500).json({ error: 'خطا در دریافت جزئیات پرونده' });
    }
  });

  apiRouter.post('/incidents', (req: Request, res: Response) => {
    try {
      if (!req.body || typeof req.body !== 'object') {
        res.status(400).json({ error: 'اطلاعات ارسالی نامعتبر است' });
        return;
      }
      const created = createIncident(req.body as Record<string, unknown>);
      res.status(201).json(created);
    } catch (error) {
      console.error('Create incident failed:', error);
      res.status(500).json({ error: 'خطا در ثبت حادثه جدید' });
    }
  });

  apiRouter.put('/incidents/:id', (req: Request, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id || !req.body || typeof req.body !== 'object') {
        res.status(400).json({ error: 'اطلاعات به‌روزرسانی نامعتبر است' });
        return;
      }
      const updated = updateIncident(id, req.body as Record<string, unknown>);
      if (!updated) {
        res.status(404).json({ error: 'پرونده حادثه مورد نظر برای ویرایش یافت نشد' });
        return;
      }
      res.json(updated);
    } catch (error) {
      console.error('Update incident failed:', error);
      res.status(500).json({ error: 'خطا در ویرایش پرونده حادثه' });
    }
  });

  apiRouter.delete('/incidents/:id', (req: Request, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id) {
        res.status(400).json({ error: 'شناسه پرونده نامعتبر است' });
        return;
      }
      const deleted = deleteIncident(id);
      if (!deleted) {
        res.status(404).json({ error: 'پرونده حادثه مورد نظر یافت نشد' });
        return;
      }
      res.json({ deleted: true, id });
    } catch (error) {
      console.error('Delete incident failed:', error);
      res.status(500).json({ error: 'خطا در حذف پرونده حادثه' });
    }
  });

  apiRouter.delete('/incidents', (req: Request, res: Response) => {
    try {
      const ids = Array.isArray(req.body?.ids) ? (req.body.ids as string[]) : [];
      if (ids.length === 0) {
        res.status(400).json({ error: 'لیست شناسه‌ها ارسال نشده است' });
        return;
      }
      const deletedCount = bulkDeleteIncidents(ids);
      res.json({ deletedCount });
    } catch (error) {
      console.error('Bulk delete via DELETE failed:', error);
      res.status(500).json({ error: 'خطا در حذف گروهی حوادث' });
    }
  });

  // Settings, Users & Notifications routes
  apiRouter.get('/settings', (_req: Request, res: Response) => {
    try {
      res.json(getSettings());
    } catch (error) {
      console.error('Get settings failed:', error);
      res.status(500).json({ error: 'خطا در دریافت تنظیمات کارخانه' });
    }
  });

  apiRouter.put('/settings', (req: Request, res: Response) => {
    try {
      if (!req.body || typeof req.body !== 'object') {
        res.status(400).json({ error: 'اطلاعات تنظیمات نامعتبر است' });
        return;
      }
      res.json(saveSettings(req.body));
    } catch (error) {
      console.error('Save settings failed:', error);
      res.status(500).json({ error: 'خطا در ذخیره تنظیمات کارخانه' });
    }
  });

  apiRouter.get('/users', (_req: Request, res: Response) => {
    try {
      res.json(getUsers());
    } catch (error) {
      console.error('Get users failed:', error);
      res.status(500).json({ error: 'خطا در دریافت لیست کاربران' });
    }
  });

  apiRouter.post('/users', (req: Request, res: Response) => {
    try {
      if (!req.body || typeof req.body !== 'object' || !req.body.id || !req.body.name) {
        res.status(400).json({ error: 'اطلاعات کاربر نامعتبر است' });
        return;
      }
      const saved = upsertUser(req.body as UserProfile);
      res.json(saved);
    } catch (error) {
      console.error('Upsert user failed:', error);
      res.status(500).json({ error: 'خطا در ذخیره اطلاعات کاربر' });
    }
  });

  apiRouter.delete('/users/:id', (req: Request, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id) {
        res.status(400).json({ error: 'شناسه کاربر نامعتبر است' });
        return;
      }
      const deleted = deleteUser(id);
      if (!deleted) {
        res.status(404).json({ error: 'کاربر مورد نظر یافت نشد' });
        return;
      }
      res.json({ deleted: true, id });
    } catch (error) {
      console.error('Delete user failed:', error);
      res.status(500).json({ error: 'خطا در حذف کاربر' });
    }
  });

  // Personnel Directory & Excel Import routes
  apiRouter.get('/personnel', (_req: Request, res: Response) => {
    try {
      res.json(getAllPersonnel());
    } catch (error) {
      console.error('Get personnel failed:', error);
      res.status(500).json({ error: 'خطا در دریافت لیست پرسنل' });
    }
  });

  apiRouter.post('/personnel/import', (req: Request, res: Response) => {
    try {
      const records = Array.isArray(req.body?.records)
        ? (req.body.records as PersonnelRecord[])
        : [];
      if (records.length === 0) {
        res.status(400).json({ error: 'هیچ ردیف معتبری برای بارگذاری ارسال نشده است' });
        return;
      }
      const mode = req.body?.mode === 'replace' ? 'replace' : 'merge';
      const syncDepartments = req.body?.syncDepartments !== false;
      const syncTotalWorkers = req.body?.syncTotalWorkers !== false;

      const result = importPersonnelBulk(records, mode, syncDepartments, syncTotalWorkers);
      res.json({
        ...result,
        personnel: getAllPersonnel(),
      });
    } catch (error) {
      console.error('Import personnel failed:', error);
      res.status(500).json({ error: 'خطا در بارگذاری گروهی لیست پرسنل' });
    }
  });

  apiRouter.post('/personnel', (req: Request, res: Response) => {
    try {
      const body = req.body as Partial<PersonnelRecord>;
      if (!body || !String(body.personnelCode || '').trim() || !String(body.fullName || '').trim()) {
        res.status(400).json({ error: 'کد پرسنلی و نام و نام خانوادگی الزامی است' });
        return;
      }
      const saved = upsertPersonnel({
        personnelCode: String(body.personnelCode).trim(),
        fullName: String(body.fullName).trim(),
        nationalId: body.nationalId ? String(body.nationalId).trim() : '',
        phone: body.phone ? String(body.phone).trim() : '',
        department: body.department ? String(body.department).trim() : 'سایر',
        startDate: body.startDate ? String(body.startDate).trim() : '',
      });
      res.json(saved);
    } catch (error) {
      console.error('Save personnel failed:', error);
      res.status(500).json({ error: 'خطا در ذخیره اطلاعات پرسنل' });
    }
  });

  apiRouter.delete('/personnel/:code', (req: Request, res: Response) => {
    try {
      const code = String(req.params.code || '').trim();
      if (!code) {
        res.status(400).json({ error: 'کد پرسنلی نامعتبر است' });
        return;
      }
      const deleted = deletePersonnel(code);
      if (!deleted) {
        res.status(404).json({ error: 'پرسنل مورد نظر یافت نشد' });
        return;
      }
      res.json({ deleted: true, personnelCode: code });
    } catch (error) {
      console.error('Delete personnel failed:', error);
      res.status(500).json({ error: 'خطا در حذف پرسنل' });
    }
  });

  apiRouter.get('/notifications', (_req: Request, res: Response) => {
    try {
      res.json(getNotifications());
    } catch (error) {
      console.error('Get notifications failed:', error);
      res.status(500).json({ error: 'خطا در دریافت اعلان‌ها' });
    }
  });

  apiRouter.post('/notifications', (req: Request, res: Response) => {
    try {
      if (!req.body || typeof req.body !== 'object') {
        res.status(400).json({ error: 'اطلاعات اعلان نامعتبر است' });
        return;
      }
      res.status(201).json(createNotification(req.body));
    } catch (error) {
      console.error('Create notification failed:', error);
      res.status(500).json({ error: 'خطا در ثبت اعلان' });
    }
  });

  apiRouter.post('/notifications/read-all', (_req: Request, res: Response) => {
    try {
      markAllNotificationsAsRead();
      res.json({ ok: true });
    } catch (error) {
      console.error('Mark all notifications read failed:', error);
      res.status(500).json({ error: 'خطا در به‌روزرسانی وضعیت اعلان‌ها' });
    }
  });

  apiRouter.post('/notifications/:id/read', (req: Request, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      if (id) {
        markNotificationAsRead(id);
      }
      res.json({ ok: true });
    } catch (error) {
      console.error('Mark notification read failed:', error);
      res.status(500).json({ error: 'خطا در به‌روزرسانی وضعیت اعلان' });
    }
  });

  apiRouter.use((_req: Request, res: Response) => {
    res.status(404).json({ error: 'مسیر API درخواست‌شده یافت نشد' });
  });

  app.use(apiPrefix, apiRouter);

  // Redirect root '/' to '${BASE_PATH}/' when BASE_PATH is non-root
  if (mountPath) {
    app.get('/', (_req: Request, res: Response) => {
      res.redirect(302, baseWithSlash);
    });
  }

  if (isProduction) {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtmlPath = path.join(distDir, 'index.html');

    app.use(mountPath || '/', express.static(distDir, { index: 'index.html' }));

    const spaHandler = (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith(apiPrefix)) {
        next();
        return;
      }
      if (fs.existsSync(indexHtmlPath)) {
        res.sendFile(indexHtmlPath);
      } else {
        res.status(503).send('برنامه هنوز build نشده است. لطفاً ابتدا npm run build را اجرا کنید.');
      }
    };

    if (mountPath) {
      app.get(mountPath, spaHandler);
      app.get(`${mountPath}/*`, spaHandler);
    } else {
      app.get('*', spaHandler);
    }
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  // Global error safety net (never leak internal DB details)
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled Express error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'خطای داخلی سرور رخ داده است' });
    }
  });

  app.listen(port, host, () => {
    console.log(
      `[DanialSteel HSE Server] Running in ${isProduction ? 'production' : 'development'} mode at http://${host}:${port}${baseWithSlash}`
    );
  });
}

void startServer();
