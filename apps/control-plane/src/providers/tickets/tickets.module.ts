import { Module } from "@nestjs/common";
import { TicketsPoller } from "./tickets.poller";
import { JiraAdapter } from "./jira.adapter";
import { TICKET_PROVIDER } from "./ticket-provider.interface";
import { StoreModule } from "../../store/store.module";

function createTicketProvider() {
  const provider = process.env["TICKET_PROVIDER"];
  switch (provider) {
    case "jira": {
      const url = process.env["JIRA_URL"];
      const email = process.env["JIRA_EMAIL"];
      const token = process.env["JIRA_TOKEN"];
      if (!url || !email || !token) return null;
      return new JiraAdapter(url, email, token, process.env["JIRA_PROJECT_KEY"]);
    }
    default:
      return null;
  }
}

@Module({
  imports: [StoreModule],
  providers: [
    {
      provide: TICKET_PROVIDER,
      useFactory: createTicketProvider,
    },
    TicketsPoller,
  ],
})
export class TicketsModule {}
