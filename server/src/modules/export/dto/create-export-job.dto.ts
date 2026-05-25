import { IsDateString, IsEnum, ValidateIf } from 'class-validator';
import { ExportFileFormat } from '../enums/export-file-format.enum';
import { ExportJobStatus } from '../enums/export-job-status.enum';
import { ExportRangeType } from '../enums/export-range-type.enum';

export class CreateExportJobDto {
  @IsEnum(ExportRangeType)
  rangeType!: ExportRangeType;

  @IsEnum(ExportFileFormat)
  fileFormat!: ExportFileFormat;

  @ValidateIf((o: CreateExportJobDto) => o.rangeType === ExportRangeType.CUSTOM)
  @IsDateString()
  startDate?: string;

  @ValidateIf((o: CreateExportJobDto) => o.rangeType === ExportRangeType.CUSTOM)
  @IsDateString()
  endDate?: string;
}

export interface ExportJobView {
  id: string;
  babyId: string;
  rangeType: ExportRangeType;
  startDate: string;
  endDate: string;
  fileFormat: ExportFileFormat;
  status: ExportJobStatus;
  fileName: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}
