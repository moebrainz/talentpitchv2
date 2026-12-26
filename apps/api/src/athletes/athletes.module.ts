import { Module } from '@nestjs/common';
import { MediaModule } from '../media/media.module.js';
import { AthletesController } from './athletes.controller.js';
import { AthletesService } from './athletes.service.js';
import { RecordsService } from './records.service.js';

@Module({
  imports: [MediaModule],
  controllers: [AthletesController],
  providers: [AthletesService, RecordsService],
  exports: [AthletesService],
})
export class AthletesModule {}
