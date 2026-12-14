import { spawnSync } from "node:child_process";
import type { Core } from "@strapi/strapi";

type Client = "postgres" | "mysql";

/** Thử mở kết nối TCP (đồng bộ, tối đa ~1,5 giây) để biết máy có đang chạy database hay không. */
const portOpen = (host: string, port: number): boolean => {
  const probe =
    "const s=require('net').connect(Number(process.argv[2]),process.argv[1]);" +
    "setTimeout(()=>process.exit(1),1500);" +
    "s.on('connect',()=>process.exit(0));s.on('error',()=>process.exit(1));";
  const result = spawnSync(
    process.execPath,
    ["-e", probe, host, String(port)],
    { timeout: 4000 },
  );
  return result.status === 0;
};

/** DATABASE_CLIENT=auto: ưu tiên PostgreSQL, nếu máy chưa chạy PostgreSQL thì dùng MySQL. */
const detectClient = (host: string): Client => {
  if (
    process.env.DATABASE_CLIENT_RESOLVED === "postgres" ||
    process.env.DATABASE_CLIENT_RESOLVED === "mysql"
  ) {
    return process.env.DATABASE_CLIENT_RESOLVED;
  }
  let picked: Client = "postgres";
  if (portOpen(host, 5432)) picked = "postgres";
  else if (portOpen(host, 3306)) picked = "mysql";
  process.env.DATABASE_CLIENT_RESOLVED = picked;
  console.warn(
    `[database] DATABASE_CLIENT=auto -> dùng ${picked === "postgres" ? "PostgreSQL" : "MySQL"}`,
  );
  return picked;
};

const config = ({
  env,
}: Core.Config.Shared.ConfigParams): Core.Config.Database => {
  const host = env("DATABASE_HOST", "127.0.0.1");
  const requested = env("DATABASE_CLIENT", "postgres");
  const client = (
    requested === "auto" ? detectClient(host) : requested
  ) as Client;

  if (client !== "postgres" && client !== "mysql") {
    throw new Error(
      `Unsupported DATABASE_CLIENT: ${requested}. Use "postgres", "mysql" or "auto".`,
    );
  }

  const ssl = env.bool("DATABASE_SSL", false) && {
    key: env("DATABASE_SSL_KEY", undefined),
    cert: env("DATABASE_SSL_CERT", undefined),
    ca: env("DATABASE_SSL_CA", undefined),
    capath: env("DATABASE_SSL_CAPATH", undefined),
    cipher: env("DATABASE_SSL_CIPHER", undefined),
    rejectUnauthorized: env.bool("DATABASE_SSL_REJECT_UNAUTHORIZED", true),
  };
  const poolSize = {
    min: env.int("DATABASE_POOL_MIN", 2),
    max: env.int("DATABASE_POOL_MAX", 10),
  };

  const connections: Record<Client, any> = {
    postgres: {
      client: "postgres",
      connection: {
        connectionString: env("DATABASE_URL"),
        host,
        port: env.int("DATABASE_PORT", 5432),
        database: env("DATABASE_NAME", "quanlythuvien"),
        user: env("DATABASE_USERNAME", "postgres"),
        password: env("DATABASE_PASSWORD"),
        ssl,
        schema: env("DATABASE_SCHEMA", "public"),
      },
      pool: poolSize,
    },
    mysql: {
      client: "mysql",
      connection: {
        host,
        port: env.int("DATABASE_PORT", 3306),
        database: env("DATABASE_NAME", "quanlythuvien"),
        user: env("DATABASE_USERNAME", "root"),
        password: env("DATABASE_PASSWORD", ""),
        charset: "utf8mb4",
        ssl,
      },
      pool: {
        ...poolSize,
        // Logic mượn/trả đọc lại dữ liệu sau khi khóa dòng (như PostgreSQL, READ COMMITTED).
        // MySQL mặc định REPEATABLE READ sẽ đọc bản chụp cũ nên phải đổi mức cách ly.
        // Không được `return` kết quả của conn.query: pool sẽ coi nó là Promise và gọi .then() gây lỗi.
        afterCreate: (
          conn: unknown,
          done: (err?: Error, conn?: unknown) => void,
        ): void => {
          (conn as any).query(
            "SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED",
            (error: Error | null) => done(error ?? undefined, conn),
          );
        },
      },
    },
  };

  return {
    connection: {
      ...connections[client],
      acquireConnectionTimeout: env.int("DATABASE_CONNECTION_TIMEOUT", 60000),
    },
  };
};

export default config;
