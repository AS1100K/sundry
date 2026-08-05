import {
  PostgreSqlContainer,
  type StartedPostgreSqlContainer
} from "@testcontainers/postgresql"
import { drizzle } from "drizzle-orm/node-postgres"
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Pool } from "pg"
import type { TestProject } from "vitest/node"

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string
  }
}

let container: StartedPostgreSqlContainer

export const setup = async (project: TestProject) => {
  container = await new PostgreSqlContainer("postgres:17-alpine").start()
  const connectionString = container.getConnectionUri()

  const migrationPool = new Pool({ connectionString })
  await migrate(drizzle(migrationPool), {
    migrationsFolder: "./src/db/migrations"
  })
  await migrationPool.end()

  project.provide("databaseUrl", connectionString)
}

export const teardown = async () => {
  await container?.stop()
}
