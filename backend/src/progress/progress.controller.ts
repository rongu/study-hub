import { Body, Controller, Get, Param, ParseIntPipe, Post, Req, UseGuards } from '@nestjs/common';
import { ProgressService } from './progress.service';
import { ToggleProgressDto } from './dto/toggle-progress.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('progress')
@UseGuards(JwtAuthGuard)
export class ProgressController {
  constructor(private readonly service: ProgressService) {}

  @Get('my/:courseId')
  myProgress(
    @Req() req: any,
    @Param('courseId', ParseIntPipe) courseId: number,
  ) {
    return this.service.findByUserAndCourse(req.user.userId, courseId);
  }

  @Post('toggle')
  toggle(@Req() req: any, @Body() dto: ToggleProgressDto) {
    return this.service.toggle(req.user.userId, dto);
  }

  @Get('course/:courseId/summary')
  summary(
    @Req() req: any,
    @Param('courseId', ParseIntPipe) courseId: number,
  ) {
    return this.service.summary(req.user.userId, courseId);
  }
}
