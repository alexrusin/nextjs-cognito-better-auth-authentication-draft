# Authentication Setup with better-auth & Cognito

## Overview

This application uses **better-auth** with AWS Cognito as a social provider for authentication. The setup includes:

- **Protected Routes**: Dashboard and Tasks pages require authentication
- **Middleware**: Automatically redirects unauthenticated users to login
- **Session Management**: Manages user sessions using better-auth
- **Logout**: Users can logout via the user menu dropdown

## How It Works

### 1. Authentication Flow

1. **Home Page**: User clicks "Get Started" button
2. **Login**: Redirected to Cognito login page
3. **Oauth**: User authenticates with Cognito
4. **Dashboard**: After successful authentication, redirected to dashboard

### 2. Protected Routes

Routes protected by middleware:

- `/dashboard` - Main dashboard page
- `/tasks` - Task management page

Unauthenticated users trying to access these routes are redirected to the home page.

### 3. Session Redirect

If an authenticated user visits the home page (`/`), they are automatically redirected to `/dashboard`.

### 4. Logout

Users can logout by:

1. Clicking the user icon in the navigation bar
2. Selecting "Logout" from the dropdown menu
3. User is redirected to the home page

## Files Structure

```
src/
├── app/
│   ├── api/auth/[...all]/route.ts    # better-auth API routes
│   ├── page.tsx                       # Home page (login)
│   ├── dashboard/
│   │   ├── layout.tsx                 # Dashboard layout
│   │   └── page.tsx                   # Dashboard page
│   └── tasks/
│       └── page.tsx                   # Tasks page
├── components/
│   ├── Navigation.tsx                 # Navigation with logout
│   └── LoginButton.tsx                # Login button (Cognito)
└── lib/
    ├── auth.ts                        # better-auth configuration
    └── auth-client.ts                 # Client-side auth utilities
middleware.ts                          # Route protection middleware
```

## Environment Variables

Create a `.env.local` file with the following variables:

```env
# MongoDB Connection
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/database

# Cognito Configuration
COGNITO_CLIENT_ID=your_cognito_client_id
COGNITO_CLIENT_SECRET=your_cognito_client_secret
COGNITO_DOMAIN=your_cognito_domain
COGNITO_REGION=us-east-1
COGNITO_USER_POOL_ID=us-east-1_xxxxxxx

# Application URL (for OAuth redirects)
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Cognito Setup

To use this authentication system, you need to set up an AWS Cognito User Pool:

1. Create a User Pool in AWS Cognito
2. Create an App Client with OAuth 2.0 settings
3. Configure the callback URL: `http://localhost:3000/api/auth/callback/cognito`
4. Add your credentials to `.env.local`

## How to Use

### Login

```typescript
import { signIn } from "@/lib/auth-client";

await signIn.social({
  provider: "cognito",
  callbackURL: "/dashboard",
});
```

### Get Current Session

```typescript
import { useSession } from "@/lib/auth-client";

export default function Component() {
  const { session, isPending } = useSession();

  if (isPending) return <div>Loading...</div>;

  return <div>{session?.user?.email}</div>;
}
```

### Logout

```typescript
import { signOut } from "@/lib/auth-client";

await signOut({
  fetchOptions: {
    onSuccess: () => {
      router.push("/");
    },
  },
});
```

## Middleware Protection

The middleware in `middleware.ts` handles:

- Checking for valid session tokens
- Redirecting unauthenticated users away from protected routes
- Redirecting authenticated users from home page to dashboard

Routes are protected using cookies that better-auth automatically manages.

## Security Considerations

1. **Session Token**: Stored securely in cookies
2. **Protected Routes**: Middleware validates before allowing access
3. **CSRF Protection**: better-auth handles CSRF token management
4. **Environment Variables**: Never commit `.env.local` to version control
