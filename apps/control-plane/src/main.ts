import "reflect-metadata";
import { config } from "dotenv";
config({ path: "../../.env" });
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({ origin: "http://localhost:3000" });

  const port = parseInt(process.env["CP_PORT"] ?? "3001", 10);
  await app.listen(port);

  console.log(`Control plane listening on http://localhost:${port}`);
}

bootstrap();
