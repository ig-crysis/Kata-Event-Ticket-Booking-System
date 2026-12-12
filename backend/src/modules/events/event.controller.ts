import type { Request, Response } from 'express';

import { parseInput } from '../../lib/parseInput';
import { parseId } from '../../lib/parseId';
import { addSeatsSchema, createEventSchema, updateEventSchema } from './event.schemas';
import type { EventService } from './event.service';
import { searchEventsSchema } from './eventSearch.schema';

export class EventController {
  constructor(private readonly events: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const input = parseInput(createEventSchema, req.body);
    res.status(201).json(await this.events.create(input));
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.events.getById(parseId(req.params)));
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const id = parseId(req.params);
    const changes = parseInput(updateEventSchema, req.body);
    res.json(await this.events.update(id, changes));
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    await this.events.delete(parseId(req.params));
    res.status(204).end();
  };

  list = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.events.listUpcoming());
  };

  search = async (req: Request, res: Response): Promise<void> => {
    const filters = parseInput(searchEventsSchema, req.query);
    res.json(await this.events.search(filters));
  };

  addSeats = async (req: Request, res: Response): Promise<void> => {
    const id = parseId(req.params);
    const { seats } = parseInput(addSeatsSchema, req.body);
    res.json(await this.events.addSeats(id, seats));
  };
}
