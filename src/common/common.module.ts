import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { JwtAuthGuard } from './jwt-auth.guard';
import { MailService } from './mail.service';
import { RolesGuard } from './roles.guard';

@Global()
@Module({
  imports: [JwtModule.register({})],
  providers: [JwtAuthGuard, RolesGuard, MailService],
  exports: [JwtModule, JwtAuthGuard, RolesGuard, MailService],
})
export class CommonModule {}
