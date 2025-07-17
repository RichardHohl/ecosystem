# Deployment Guide

## Production Deployment Checklist

### 1. Supabase Setup
- [ ] Create production Supabase project
- [ ] Run database migrations: `supabase db push`
- [ ] Configure RLS policies
- [ ] Set up authentication providers
- [ ] Configure storage buckets

### 2. Vercel Setup
- [ ] Connect GitHub repository to Vercel
- [ ] Configure build settings:
  - Build Command: `npm run build`
  - Output Directory: `apps/web/.next`
  - Install Command: `npm ci`

### 3. Environment Variables (Vercel)
Set these in your Vercel dashboard:

**Required:**
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_APP_URL`

**Optional:**
- `NEXT_PUBLIC_ANALYTICS_ID`
- `SENTRY_DSN`

### 4. GitHub Secrets
Configure these secrets in your GitHub repository:

**For CI/CD:**
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

**For Vercel Deployment:**
- `VERCEL_TOKEN`
- `VERCEL_ORG_ID`
- `VERCEL_PROJECT_ID`

### 5. Domain Configuration
- [ ] Configure custom domain in Vercel
- [ ] Update CORS settings in Supabase
- [ ] Update authentication redirect URLs

### 6. Monitoring & Analytics
- [ ] Set up error tracking (Sentry)
- [ ] Configure analytics
- [ ] Set up uptime monitoring

## Deployment Commands

### Local Development
```bash
npm install
npm run dev
```

### Production Build
```bash
npm run build
npm run start
```

### Database Migrations
```bash
cd supabase
supabase db push
```

## Troubleshooting

### Common Issues:
1. **Build failures**: Check environment variables
2. **Database connection**: Verify Supabase URL and keys
3. **Authentication errors**: Check redirect URLs
4. **CORS issues**: Update Supabase CORS settings
