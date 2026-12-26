export class HealthService {
  getHealth() {
    return { status: "healthy" as const, uptime: Math.floor(process.uptime()), timestamp: new Date().toISOString() };
  }
}
