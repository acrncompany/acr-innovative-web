import { BadRequestException, Body, Controller, Param, Patch, ValidationPipe } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { failWith } from './crud';
import { UpdatePageBlocksDto } from './dto';
import { prepareBlock } from './resources';

/**
 * Saves all changed texts and pictures of one page together: PATCH /api/admin/pages/<key>/blocks.
 * Either every change is saved or none is (one transaction). Used by the admin's page editor.
 */
@Controller('api/admin/pages')
export class PageBlocksController {
  constructor(private readonly prisma: PrismaService) {}

  @Patch(':key/blocks')
  async update(
    @Param('key') key: string,
    @Body(new ValidationPipe({ whitelist: true, transform: true, expectedType: UpdatePageBlocksDto })) dto: UpdatePageBlocksDto,
  ) {
    const existing = await this.prisma.contentBlock.findMany({ where: { pageKey: key, id: { in: dto.blocks.map((b) => b.id) } } });
    const byId = new Map(existing.map((b) => [b.id, b]));
    if (byId.size !== dto.blocks.length) throw new BadRequestException('Some of these texts do not belong to this page. Please reload the page and try again.');
    try {
      return await this.prisma.$transaction(
        dto.blocks.map(({ id, value, mediaId }) =>
          this.prisma.contentBlock.update({ where: { id }, data: prepareBlock({ value, mediaId }, byId.get(id)), include: { media: true } }),
        ),
      );
    } catch (e) {
      return failWith(e, 'save');
    }
  }
}
