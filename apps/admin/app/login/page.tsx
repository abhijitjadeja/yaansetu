import { login } from "./actions";

type LoginPageProps = {
  searchParams?: Promise<{
    message?: string;
    error?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50">
      <form className="flex w-96 flex-col gap-4 rounded-lg bg-white p-8 shadow-md">
        <h1 className="text-2xl font-bold text-slate-800">Yaansetu Admin</h1>
        <p className="mb-4 text-sm text-slate-500">
          The Bridge to your Inventory
        </p>

        <label className="text-sm font-medium" htmlFor="email">
          Email
        </label>
        <input
          className="rounded border p-2"
          id="email"
          name="email"
          placeholder="you@dealer.com"
          required
        />

        <label className="text-sm font-medium" htmlFor="password">
          Password
        </label>
        <input
          className="rounded border p-2"
          id="password"
          name="password"
          placeholder="********"
          required
          type="password"
        />

        <button
          className="rounded bg-blue-600 p-2 text-white hover:bg-blue-700"
          formAction={login}
        >
          Log In
        </button>

        {params?.message && (
          <p className="mt-4 rounded bg-blue-100 p-4 text-center text-blue-700">
            {params.message}
          </p>
        )}
        {params?.error && (
          <p className="mt-4 rounded bg-red-100 p-4 text-center text-red-700">
            {params.error}
          </p>
        )}
      </form>
    </div>
  );
}
