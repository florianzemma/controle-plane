import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { DaemonWsService } from "./daemon/daemon-ws.service";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({ origin: "http://localhost:3000" });

  const port = parseInt(process.env["CP_PORT"] ?? "3001", 10);
  await app.listen(port);

  // Attach daemon WS handler to the HTTP server after it's listening
  const server = app.getHttpServer();
  const daemonWs = app.get(DaemonWsService);
  daemonWs.attachToHttpServer(server);

  console.log(`Control plane listening on http://localhost:${port}`);
  console.log(`Daemon WS endpoint: ws://localhost:${port}/daemon`);
}

bootstrap();
