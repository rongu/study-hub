import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

const makeFilename = (req: any, file: any, cb: any) => {
  const safeName = file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, '_');
  cb(null, `${Date.now()}-${safeName}`);
};

@Controller('files')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
export class FilesController {
  @Post('upload/course-image')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads/course-images',
        filename: makeFilename,
      }),
      fileFilter: (_req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
          return cb(new BadRequestException('Ch? ch?p nh?n file ?nh'), false);
        }
        cb(null, true);
      },
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  uploadCourseImage(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('Kh?ng c? file');
    return {
      url: `http://localhost:3000/uploads/course-images/${file.filename}`,
      filename: file.filename,
    };
  }

  @Post('upload/lesson-video')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads/lesson-videos',
        filename: makeFilename,
      }),
      fileFilter: (_req, file, cb) => {
        if (!file.mimetype.startsWith('video/')) {
          return cb(new BadRequestException('Ch? ch?p nh?n file video'), false);
        }
        cb(null, true);
      },
      limits: { fileSize: 500 * 1024 * 1024 },
    }),
  )
  uploadLessonVideo(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('Kh?ng c? file');
    return {
      url: `http://localhost:3000/uploads/lesson-videos/${file.filename}`,
      storagePath: `uploads/lesson-videos/${file.filename}`,
      filename: file.filename,
    };
  }

  @Post('upload/lesson-audio')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads/lesson-audios',
        filename: makeFilename,
      }),
      fileFilter: (_req, file, cb) => {
        if (!file.mimetype.startsWith('audio/')) {
          return cb(new BadRequestException('Ch? ch?p nh?n file audio'), false);
        }
        cb(null, true);
      },
      limits: { fileSize: 50 * 1024 * 1024 },
    }),
  )
  uploadLessonAudio(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('Kh?ng c? file');
    return {
      url: `http://localhost:3000/uploads/lesson-audios/${file.filename}`,
      filename: file.filename,
    };
  }

  @Post('upload/lesson-image')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads/lesson-images',
        filename: makeFilename,
      }),
      fileFilter: (_req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
          return cb(new BadRequestException('Ch? ch?p nh?n file ?nh'), false);
        }
        cb(null, true);
      },
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  uploadLessonImage(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('Kh?ng c? file');
    return {
      url: `http://localhost:3000/uploads/lesson-images/${file.filename}`,
      filename: file.filename,
    };
  }
}
