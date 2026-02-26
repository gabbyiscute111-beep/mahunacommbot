const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const mongoose = require('mongoose');
const Status = require('../../Schemas.js/vanitySchema');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('vanity')
        .setDescription('set or update your vanity !')
        .addStringOption(option =>
            option.setName('name')
                .setDescription('the vanity to track (dont add /)')
                .setRequired(false)
        )        .addRoleOption(option =>
            option.setName('role')
                .setDescription('the role to assign')
                .setRequired(false)
        )
        .addChannelOption(option =>
            option.setName('channel')
                .setDescription('the channel to send vanity embed')
                .setRequired(false)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    async execute(interaction) {
        try {
            if (!interaction.deferred && !interaction.replied) {
                await interaction.deferReply({ ephemeral: true });
            }

            const vanity = interaction.options.getString('name');
            const role = interaction.options.getRole('role');
            const channel = interaction.options.getChannel('channel');

            let statusData = await Status.findOne({ userid: interaction.user.id, guildId: interaction.guild.id });
            if (!statusData) {
                statusData = new Status({ userid: interaction.user.id, guildId: interaction.guild.id, status: 'active' });
            }

            if (vanity !== null && vanity !== undefined) statusData.vanity = vanity;
            if (role) statusData.vanityRole = role.id;
            if (channel) statusData.channel = channel.id;
            await statusData.save();

            let replyMsg = '';
            if (vanity) replyMsg = `<a:mizuki_walk:1451442334758867010>   𓈒  ˖ ⁺  your vanity is now set to${vanity ? ` /${vanity}` : ''}!`;
            if (role) replyMsg += `\n ࣪   ⊹  role to assign: <@&${role.id}>  ✿゙`;
            if (channel) replyMsg += `\n<a:mizuki_walk:1451442334758867010>   𓈒  ˖ ⁺  channel to send embed: <#${channel.id}>`;

            const response = { content: replyMsg || 'Vanity configuration updated!' };
            if (interaction.deferred || interaction.replied) {
                await interaction.editReply(response);
            } else {
                await interaction.reply({ ...response, ephemeral: true });
            }
        } catch (err) {
            console.error('Error in /vanity:', err);
            try {
                if (interaction.deferred || interaction.replied) {
                    await interaction.editReply({ content: '<a:kanade_thinking:1451427231434805421>    error ! failure to process your request! try again later.' });
                } else {
                    await interaction.reply({ content: '<a:kanade_thinking:1451427231434805421>    error ! failure to process your request! try again later.', ephemeral: true });
                }
            } catch (replyError) {
                console.error('Failed to send error message:', replyError);
            }
        }
    }
};