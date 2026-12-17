import * as fs from 'node:fs/promises'
import * as path from 'node:path'
import { Injectable, Logger, OnModuleInit } from '@nestjs/common'

@Injectable()
export class SkillInitService implements OnModuleInit {
  private readonly logger = new Logger(SkillInitService.name)
  private readonly sourceDir = path.join(__dirname, 'skills')
  private readonly targetDir = path.join(process.cwd(), '.claude-session', '.claude', 'skills')

  async onModuleInit(): Promise<void> {
    try {
      await this.initializeSkills()
      this.logger.log(`Skills dynamically initialized into: ${this.targetDir}`)
    }
    catch (error) {
      this.logger.error('Failed to initialize skills', error)
    }
  }

  private async initializeSkills(): Promise<void> {
    await fs.mkdir(this.targetDir, { recursive: true })

    try {
      const entries = await fs.readdir(this.sourceDir, { withFileTypes: true })
      const skillDirs = entries.filter(entry => entry.isDirectory()).map(entry => entry.name)

      await Promise.all(skillDirs.map(skillName => this.copySkillDirectory(skillName)))
      this.logger.log(`Successfully synced ${skillDirs.length} agent skills to isolated session directory.`)
    }
    catch (error) {
      this.logger.warn(`Could not read source skills directory: ${this.sourceDir}`, error)
    }
  }

  private async copySkillDirectory(skillName: string): Promise<void> {
    const src = path.join(this.sourceDir, skillName)
    const destProject = path.join(this.targetDir, skillName)

    try {
      await fs.cp(src, destProject, { recursive: true, force: true })
    }
    catch (err) {
      this.logger.warn(`Failed to sync skill ${skillName} to session dir: ${(err as Error)?.message}`)
    }
  }
}

