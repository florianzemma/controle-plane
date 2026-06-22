import { Controller, Post, Body, HttpException, HttpStatus } from "@nestjs/common";

interface LaunchBody {
  repo: string;
  branch: string;
  ticket: string;
}

@Controller("api/launch")
export class LaunchController {
  private readonly launcherUrl =
    process.env["LAUNCHER_URL"] ?? "http://localhost:3002";

  @Post()
  async launch(@Body() body: LaunchBody): Promise<{ ok: boolean }> {
    try {
      const res = await globalThis.fetch(`${this.launcherUrl}/launch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        throw new HttpException(`Launcher responded ${res.status}`, HttpStatus.BAD_GATEWAY);
      }
      return { ok: true };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new HttpException(
        `Launcher unreachable: ${(err as Error).message}`,
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }
}
