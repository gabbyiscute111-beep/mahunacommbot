require('dotenv').config(); 
const fs = require('fs');
const path = require('path');
const token = process.env.TOKEN 
const clientId = process.env.CLIENT_ID;
const guildId = process.env.GUILD_ID;

process.on('unhandledRejection', (reason, promise) => {
    console.log('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
    console.log('Uncaught Exception:', error);
});

const { Client, Events, GatewayIntentBits, ActivityType, EmbedBuilder } = require('discord.js');
const mongoose = require('mongoose');
const client = new Client({ 
   intents: [
     GatewayIntentBits.Guilds, 
     GatewayIntentBits.GuildMembers,
     GatewayIntentBits.GuildMessages,
     GatewayIntentBits.MessageContent,
     GatewayIntentBits.GuildMessageReactions,
     GatewayIntentBits.GuildPresences
   ] 
});
console.log("Gateway intents working!")

client.commands = new Map();
const commandFolders = fs.readdirSync(path.join(__dirname, 'commands'));
for (const folder of commandFolders) {
   const commandFiles = fs.readdirSync(path.join(__dirname, 'commands', folder)).filter(file => file.endsWith('.js'));
   for (const file of commandFiles) {
      const command = require(`./commands/${folder}/${file}`);
      if (command.data && command.execute) {
         client.commands.set(command.data.name, command);
      }
   }
}

client.on('interactionCreate', async interaction => {
   if (interaction.isCommand()) {
      const command = client.commands.get(interaction.commandName);
      if (!command) return;
      try {
         await command.execute(interaction);
      } catch (error) {
         console.error('Command execution error:', error);
         try {
            if (interaction.deferred || interaction.replied) {
               await interaction.editReply({ content: 'Error found handling this command contact herillusions!' });
            } else {
               await interaction.reply({ content: 'Error found handling this command contact herillusions!', flags: 64 });
            }
         } catch (replyError) {
            console.error('Failed to send error message:', replyError);
         }
      }
   }
   // Handle modal submissions for vanity embed
   if (interaction.isModalSubmit && interaction.isModalSubmit()) {
      await handleVanityModal(interaction);
      return;
   }
   // Handle button interactions for vanity embed
   if (interaction.isButton()) {
      const vanityEmbed = client.commands.get('embed');
      if (vanityEmbed && typeof vanityEmbed.handleButton === 'function') {
         try {
            await vanityEmbed.handleButton(interaction);
         } catch (error) {
            console.error('Button handler error:', error);
            try {
               await interaction.reply({ content: '<a:kanade_thinking:1451427231434805421> error handling button interaction. Contact herillusions!', ephemeral: true });
            } catch (replyError) {
               console.error('Failed to send button error message:', replyError);
            }
         }
      }
   }
});

client.login(token);


client.once(Events.ClientReady, async readyClient => {
    console.log(`YoYo Gabby ! ${readyClient.user.tag} is online and freaky`);
})

mongoose.connect(process.env.MONGODBURI, {
 }).then(() => {
   console.log('Connected to MongoDB');
}).catch(err => {
   console.error('MongoDB connection error:', err);
   console.log('Bot will continue running but database features may not work...');
});

 mongoose.connection.on('error', (err) => {
   console.error('MongoDB runtime error:', err);
});

mongoose.connection.on('disconnected', () => {
   console.log('MongoDB disconnected. Attempting to reconnect...');
});
   // Wrap modal handler logic in an async function for CommonJS compatibility
   async function handleVanityModal(interaction) {
      const vanityEmbed = client.commands.get('embed');
      if (vanityEmbed && vanityEmbed.handleModal) {
         try {
            await vanityEmbed.handleModal(interaction);
         } catch (error) {
            console.error('Error in vanity modal handler:', error);
            // Only try to respond if the interaction hasn't been handled yet
            try {
               if (!interaction.replied && !interaction.deferred) {
                  await interaction.reply({ content: '<a:kanade_thinking:1451427231434805421> there was an error handling the modal.', ephemeral: true });
               } else if (interaction.deferred && !interaction.replied) {
                  await interaction.editReply({ content: '<a:kanade_thinking:1451427231434805421> there was an error handling the modal.' });
               }
            } catch (replyError) {
               console.error('Error sending error reply:', replyError.message);
            }
         }
      }
   }
   // If you need to call this, do: handleVanityModal(interaction);
const Vanity = require('./Schemas.js/vanitySchema.js'); // Adjust path as needed
client.on(Events.PresenceUpdate, async (oldPresence, newPresence) => {
   if (!newPresence || !newPresence.user || !newPresence.guild) return;

   // Find the custom vanity activity (type 4) for old and new presence
   const getCustomvanity = (presence) => {
      if (!presence || !presence.activities) return null;
      return presence.activities.find(a => a.type === 4 && a.state);
   };
   const oldCustomvanity = getCustomvanity(oldPresence);
   const newCustomvanity = getCustomvanity(newPresence);

   let vanityData;
   try {
      vanityData = await Vanity.findOne({ userid: newPresence.user.id, guildId: newPresence.guild.id });
   } catch (error) {
      console.error('Database error fetching vanity data:', error.message);
      return;
   }
   if (!vanityData || !vanityData.vanity || !vanityData.channel || vanityData.enabled === false) return;

   // Check if the custom vanity matches the user's vanity
   const oldHasVanity = oldCustomvanity && oldCustomvanity.state.toLowerCase().includes(vanityData.vanity.toLowerCase());
   const newHasVanity = newCustomvanity && newCustomvanity.state.toLowerCase().includes(vanityData.vanity.toLowerCase());
   const roleId = vanityData.vanityRole || process.env.VANITY_ROLE_ID;
   let member;
   let roleMention = '';
   try {
      member = await newPresence.guild.members.fetch(newPresence.user.id);
   } catch (e) {
      console.error('Failed to fetch member for vanity role:', e);
   }
   if (roleId) {
      roleMention = `<@&${roleId}>`;
   }
   // Helper to get the role, fetch if not cached
   async function getRole(guild, roleId) {
      let role = guild.roles.cache.get(roleId);
      if (!role) {
         try {
            role = await guild.roles.fetch(roleId);
         } catch (e) {
         }
      }
      return role;
   }
   // Only send embed and add role if vanity is newly detected
   if (!oldHasVanity && newHasVanity) {
      // Build the embed using the user's saved config (status-setup) and replace variables
      const replaceVars = (str) => {
         if (!str) return str;
         return str
            .replace(/{user}/gi, `<@${newPresence.user.id}>`)
            .replace(/{username}/gi, newPresence.user.username)
            .replace(/{server_name}/gi, newPresence.guild.name)
            .replace(/{vanity}/gi, vanityData.vanity || '')
            .replace(/{role}/gi, roleMention)
            .replace(/{server_avatar}/gi, newPresence.guild.iconURL({ dynamic: true, size: 256 }) || '')
            .replace(/{user_avatar}/gi, newPresence.user.displayAvatarURL({ dynamic: true, size: 256 }) || '');
      };
      const embed = new EmbedBuilder();
      if (vanityData.title) embed.setTitle(replaceVars(vanityData.title));
      if (vanityData.description) embed.setDescription(replaceVars(vanityData.description));
      if (vanityData.color) embed.setColor(vanityData.color);
      if (vanityData.footer) {
         const footerObj = { text: replaceVars(vanityData.footer) };
         if (vanityData.footerIcon) footerObj.iconURL = replaceVars(vanityData.footerIcon);
         embed.setFooter(footerObj);
      }
      if (vanityData.timestamp) embed.setTimestamp();
      if (vanityData.image) embed.setImage(replaceVars(vanityData.image));
      if (vanityData.thumbnail) embed.setThumbnail(replaceVars(vanityData.thumbnail));
      if (vanityData.author) {
         const authorObj = { name: replaceVars(vanityData.author) };
         if (vanityData.authorIcon) authorObj.iconURL = replaceVars(vanityData.authorIcon);
         embed.setAuthor(authorObj);
      }
      // fallback if no title/desc
      if (!vanityData.title && !vanityData.description) {
         embed.setTitle('Vanity Detected!');
         embed.setDescription(`${newPresence.user.tag} set their status to ${vanityData.vanity}${roleMention ? ` | ${roleMention}` : ''}`);
      }
      const channel = newPresence.guild.channels.cache.get(vanityData.channel);
      if (channel && channel.isTextBased()) {
         await channel.send({ embeds: [embed] });
      }
      // Give a role if set in DB, else fallback to env
      if (roleId && member && !member.roles.cache.has(roleId)) {
         const role = await getRole(newPresence.guild, roleId);
         if (!role) {
            console.warn(`Vanity role with ID ${roleId} does not exist in this guild.`);
         } else {
            try {
               await member.roles.add(roleId, 'Vanity detected in status');
            } catch (e) {
               console.error('Failed to add vanity role:', e);
            }
         }
      }
   } else if (oldHasVanity && !newHasVanity) {
      // Remove the role if present (do NOT send an embed)
      if (roleId && member && member.roles.cache.has(roleId)) {
         const role = await getRole(newPresence.guild, roleId);
         if (!role) {
            console.warn(`Vanity role with ID ${roleId} does not exist in this guild.`);
         } else {
            try {
               await member.roles.remove(roleId, 'Vanity removed from status');
            } catch (e) {
               console.error('Failed to remove vanity role:', e);
            }
         }
      }
   }
});