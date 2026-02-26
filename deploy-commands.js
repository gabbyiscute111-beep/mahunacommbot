const { REST, Routes } = require('discord.js');
require('dotenv').config();
const fs = require('fs');
const token = process.env.TOKEN;
const clientId = process.env.CLIENT_ID;

const commands = [];
function getAllCommandFiles(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(file => {
        const filePath = `${dir}/${file}`;
        const stat = fs.statSync(filePath);
        if (stat && stat.isDirectory()) {
            results = results.concat(getAllCommandFiles(filePath));
        } else if (file.endsWith('.js')) {
            results.push(filePath);
        }
    });
    return results;
}

const commandFiles = getAllCommandFiles('./commands');
for (const file of commandFiles) {
    const command = require(file);
    if ('data' in command && 'execute' in command) {
        commands.push(command.data.toJSON());
    } else {
        console.log(`[WARNING] The command at ${file} is missing a required "data" or "execute" property.`);
    }
}

const isMissing = value => !value || value.trim() === '' || value.trim().toLowerCase() === 'undefined';

if (isMissing(token) || isMissing(clientId)) {
    const missing = [
        isMissing(token) ? 'TOKEN' : null,
        isMissing(clientId) ? 'CLIENT_ID' : null,
    ].filter(Boolean);
    throw new Error(`Missing required env var(s): ${missing.join(', ')}`);
}

const rest = new REST({ version: '10' }).setToken(token);

(async () => {
    try {
        console.log('Started refreshing application (/) global commands.');

        await rest.put(
            Routes.applicationCommands(clientId),
            { body: commands },
        );

        console.log('Successfully reloaded application (/) global commands.');
        console.log('Global commands can take up to 1 hour to appear.');
    } catch (error) {
        console.error(error);
    }
})();

