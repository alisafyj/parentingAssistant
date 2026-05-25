import { Body, Controller, Get, Patch, Query } from '@nestjs/common';
import {
  AuthUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { ReminderPreferenceQueryDto } from './dto/reminder-preference-query.dto';
import { UpdateReminderPreferenceDto } from './dto/update-reminder-preference.dto';
import { ReminderService } from './reminder.service';

@Controller('reminder')
export class ReminderController {
  constructor(private readonly reminderService: ReminderService) {}

  @Get('preferences')
  getPreferences(
    @CurrentUser() user: AuthUser,
    @Query() query: ReminderPreferenceQueryDto,
  ) {
    return this.reminderService.getPreferences(user.userId, query.babyId);
  }

  @Patch('preferences')
  updatePreferences(
    @CurrentUser() user: AuthUser,
    @Query() query: ReminderPreferenceQueryDto,
    @Body() dto: UpdateReminderPreferenceDto,
  ) {
    return this.reminderService.updatePreferences(
      user.userId,
      query.babyId,
      dto,
    );
  }
}
